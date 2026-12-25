import type { Express, Request, Response } from 'express';
import type {
  DiceMerchCategory,
  DiceMerchProduct,
  DiceMerchResponse,
  DiceMerchUnit,
} from './src/types/merch.ts';

const KETCHUP_API_BASE = 'https://cms-shop.ketchupofficial.com/api/v1';
const KETCHUP_STORE_URL = 'https://shop.ketchupofficial.com';
const KETCHUP_DICE_ARTIST_ID = 5;
const KETCHUP_DICEBLUE_ARTIST_ID = 7;
const KETCHUP_DICERED_ARTIST_ID = 8;

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const FETCH_TIMEOUT_MS = 8000;

interface RawKetchupProduct {
  product_id?: number | string;
  sku_id?: string;
  product_type?: unknown;
  cover_image?: string;
  title?: string;
  price?: number | string;
  discount?: boolean;
  price_discount?: number | string;
  price_free_text?: string;
  show_add_to_cart?: boolean;
  is_member_only?: boolean;
  member_price?: number | string;
  member_discount_percent?: number | string;
}

interface RawKetchupListResponse {
  status?: boolean;
  product?: {
    title?: string;
    data?: RawKetchupProduct[];
  };
}

let cachedSnapshot: { data: DiceMerchResponse; expiresAt: number } | null = null;
let inFlightFetch: Promise<DiceMerchResponse> | null = null;

function parseNumericPrice(raw: unknown): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  if (typeof raw === 'string') {
    const cleaned = raw.replace(/[^\d.]/g, '');
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function formatThb(amount: number): string {
  return `฿${Math.round(amount).toLocaleString('en-US')}`;
}

function isSafeHttpsUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function classifyCategory(title: string): DiceMerchCategory {
  const upper = title.toUpperCase();
  if (upper.includes('PHOTOCARD')) return 'photocard';
  if (upper.includes('STICKER')) return 'sticker';
  if (
    upper.includes('ALBUM') ||
    upper.includes('VINYL') ||
    /\bCD\b/.test(upper)
  ) {
    return 'album';
  }
  if (
    upper.includes('T-SHIRT') ||
    upper.includes('TEE') ||
    upper.includes('SHIRT') ||
    upper.includes('HOODIE') ||
    upper.includes('JACKET') ||
    upper.includes('CAP') ||
    upper.includes('BAG')
  ) {
    return 'apparel';
  }
  return 'other';
}

function classifyUnit(title: string, membershipUnit: DiceMerchUnit): DiceMerchUnit {
  if (membershipUnit === 'DICEBLUE' || membershipUnit === 'DICERED') {
    return membershipUnit;
  }
  const upper = title.toUpperCase();
  if (upper.includes('DICEBLUE')) return 'DICEBLUE';
  if (upper.includes('DICERED')) return 'DICERED';
  return 'DICE';
}

function normalizeBadges(rawType: unknown): string[] {
  if (!Array.isArray(rawType)) return [];
  return rawType
    .map((item) => (typeof item === 'string' ? item.trim().toUpperCase() : ''))
    .filter(Boolean);
}

function sortProductsForShowcase(products: DiceMerchProduct[]): DiceMerchProduct[] {
  const categoryRank: Record<DiceMerchCategory, number> = {
    photocard: 0,
    album: 1,
    apparel: 2,
    other: 3,
    sticker: 4,
  };
  return [...products].sort((a, b) => {
    const aNew = a.badges.includes('NEW') ? 0 : 1;
    const bNew = b.badges.includes('NEW') ? 0 : 1;
    if (aNew !== bNew) return aNew - bNew;

    if (a.available !== b.available) return a.available ? -1 : 1;

    const aRank = categoryRank[a.category] ?? 9;
    const bRank = categoryRank[b.category] ?? 9;
    if (aRank !== bRank) return aRank - bRank;

    return b.id - a.id;
  });
}

async function fetchArtistProducts(artistId: number): Promise<RawKetchupProduct[]> {
  const response = await fetch(`${KETCHUP_API_BASE}/product/list`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: KETCHUP_STORE_URL,
      Referer: `${KETCHUP_STORE_URL}/`,
      'User-Agent': 'Mozilla/5.0 (compatible; PrizeForDice/1.0)',
    },
    body: JSON.stringify({ per_page: 100, artist_id: artistId }),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Ketchup Shop API HTTP ${response.status} for artist ${artistId}`);
  }
  const payload = (await response.json()) as RawKetchupListResponse;
  const list = payload?.product?.data;
  return Array.isArray(list) ? list : [];
}

async function fetchLiveDiceProducts(): Promise<DiceMerchResponse> {
  const [diceList, blueList, redList] = await Promise.all([
    fetchArtistProducts(KETCHUP_DICE_ARTIST_ID),
    fetchArtistProducts(KETCHUP_DICEBLUE_ARTIST_ID).catch(() => []),
    fetchArtistProducts(KETCHUP_DICERED_ARTIST_ID).catch(() => []),
  ]);

  const unitByProductId = new Map<number, DiceMerchUnit>();
  for (const item of blueList) {
    const id = Number(item.product_id);
    if (Number.isFinite(id) && id > 0) unitByProductId.set(id, 'DICEBLUE');
  }
  for (const item of redList) {
    const id = Number(item.product_id);
    if (Number.isFinite(id) && id > 0) unitByProductId.set(id, 'DICERED');
  }

  const deduped = new Map<number, DiceMerchProduct>();
  const combined = [...diceList, ...blueList, ...redList];

  for (const raw of combined) {
    const id = Number(raw.product_id);
    if (!Number.isFinite(id) || id <= 0 || deduped.has(id)) continue;

    const title = typeof raw.title === 'string' ? raw.title.trim() : '';
    if (!title) continue;

    const price = parseNumericPrice(raw.price);
    const rawDiscountPrice = parseNumericPrice(raw.price_discount);
    const hasDiscount = Boolean(raw.discount && rawDiscountPrice > 0 && rawDiscountPrice < price);

    const badges = normalizeBadges(raw.product_type);
    const soldOutBadge = badges.some((b) => b.includes('SOLD OUT') || b === 'OUT OF STOCK');
    const available = Boolean(raw.show_add_to_cart) && !soldOutBadge;

    const isMemberOnly = Boolean(raw.is_member_only);
    const rawMemberDiscountPct = parseNumericPrice(raw.member_discount_percent);
    const rawMemberPrice = parseNumericPrice(raw.member_price);
    // Guard against upstream API parsing bug on comma-separated strings (e.g. "1,050" -> member_price: 1)
    const validMemberPrice =
      (isMemberOnly || rawMemberDiscountPct > 0) &&
      rawMemberPrice > 0 &&
      (price === 0 || (rawMemberPrice < price && rawMemberPrice >= price * 0.2))
        ? rawMemberPrice
        : null;

    const membershipUnit = unitByProductId.get(id) ?? 'DICE';
    const unit = classifyUnit(title, membershipUnit);
    const category = classifyCategory(title);
    const coverImage = isSafeHttpsUrl(raw.cover_image);

    deduped.set(id, {
      id,
      skuId: typeof raw.sku_id === 'string' ? raw.sku_id : '',
      title,
      unit,
      category,
      price,
      priceFormatted: price > 0 ? formatThb(price) : (raw.price_free_text || '').trim() || '฿0',
      hasDiscount,
      discountPrice: hasDiscount ? rawDiscountPrice : null,
      discountPriceFormatted: hasDiscount ? formatThb(rawDiscountPrice) : null,
      priceFreeText: typeof raw.price_free_text === 'string' ? raw.price_free_text.trim() : '',
      badges,
      available,
      isMemberOnly,
      memberPrice: validMemberPrice,
      coverImage,
      productUrl: `${KETCHUP_STORE_URL}/product/${id}`,
    });
  }

  const products = sortProductsForShowcase(Array.from(deduped.values()));
  return {
    ok: true,
    source: 'shop.ketchupofficial.com',
    storeUrl: KETCHUP_STORE_URL,
    artistUrl: `${KETCHUP_STORE_URL}/artist/${KETCHUP_DICE_ARTIST_ID}`,
    fetchedAt: new Date().toISOString(),
    cached: false,
    stale: false,
    total: products.length,
    products,
  };
}

export function registerKetchupShopRoutes(app: Express): void {
  app.get('/backend/shop/dice-products', async (_req: Request, res: Response) => {
    const now = Date.now();
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');

    if (cachedSnapshot && now < cachedSnapshot.expiresAt) {
      res.json({
        ...cachedSnapshot.data,
        cached: true,
        stale: false,
      });
      return;
    }

    try {
      if (!inFlightFetch) {
        inFlightFetch = fetchLiveDiceProducts().finally(() => {
          inFlightFetch = null;
        });
      }
      const fresh = await inFlightFetch;
      cachedSnapshot = {
        data: fresh,
        expiresAt: Date.now() + CACHE_TTL_MS,
      };
      res.json(fresh);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err || 'Upstream error');
      console.error('Failed to fetch Ketchup Shop DICE products:', msg);
      if (cachedSnapshot) {
        res.json({
          ...cachedSnapshot.data,
          cached: true,
          stale: true,
        });
        return;
      }
      res.status(502).json({
        ok: false,
        error: 'KETCHUP_SHOP_UNAVAILABLE',
        message: 'Unable to load official DICE merchandise right now.',
        storeUrl: KETCHUP_STORE_URL,
        artistUrl: `${KETCHUP_STORE_URL}/artist/${KETCHUP_DICE_ARTIST_ID}`,
        products: [],
        total: 0,
      });
    }
  });
}
