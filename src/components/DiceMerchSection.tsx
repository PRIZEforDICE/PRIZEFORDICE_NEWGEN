import { motion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import type { DiceMerchCategory, DiceMerchProduct, DiceMerchResponse } from '../types/merch';
import { DiceMark } from './DiceMark';

const DEFAULT_STORE_URL = 'https://shop.ketchupofficial.com';
const DEFAULT_ARTIST_URL = 'https://shop.ketchupofficial.com/artist/5';

type FilterKey = 'all' | DiceMerchCategory;

interface DiceMerchSectionProps {
  variant?: 'desktop' | 'mobile';
}

// Shared module-level cache so standalone mode (which renders both mobile & lg:block desktop) fetches only once.
let clientMerchCache: DiceMerchResponse | null = null;
let clientMerchPromise: Promise<DiceMerchResponse> | null = null;

async function loadDiceMerch(force = false): Promise<DiceMerchResponse> {
  if (!force && clientMerchCache && clientMerchCache.ok) {
    return clientMerchCache;
  }
  if (!force && clientMerchPromise) {
    return clientMerchPromise;
  }
  clientMerchPromise = fetch('/backend/shop/dice-products', {
    headers: { Accept: 'application/json' },
  })
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as DiceMerchResponse;
      if (!data.ok || !Array.isArray(data.products)) {
        throw new Error('Invalid merch payload');
      }
      clientMerchCache = data;
      return data;
    })
    .finally(() => {
      clientMerchPromise = null;
    });
  return clientMerchPromise;
}

function getCategoryLabel(category: FilterKey, isEn: boolean): string {
  switch (category) {
    case 'all':
      return isEn ? 'All Items' : 'ทั้งหมด';
    case 'photocard':
      return isEn ? 'Photocards' : 'โฟโต้การ์ด';
    case 'album':
      return isEn ? 'Album' : 'อัลบั้ม';
    case 'apparel':
      return isEn ? 'Apparel' : 'เสื้อผ้า';
    case 'sticker':
      return isEn ? 'Stickers' : 'สติกเกอร์';
    default:
      return isEn ? 'Others' : 'อื่นๆ';
  }
}

function getPrimaryStamp(
  product: DiceMerchProduct,
  isEn: boolean
): { label: string; className: string } | null {
  if (!product.available) {
    return {
      label: isEn ? 'SOLD OUT' : 'สินค้าหมด',
      className: 'bg-[#292520]/88 text-[#FAF3E8]',
    };
  }
  if (product.badges.includes('PRE-ORDER')) {
    return {
      label: 'PRE-ORDER',
      className: 'bg-[#1F4234]/90 text-[#FAF3E8]',
    };
  }
  if (product.badges.includes('NEW')) {
    return {
      label: 'NEW',
      className: 'bg-[#A52B35]/92 text-[#FAF3E8]',
    };
  }
  if (product.badges.includes('HOT')) {
    return {
      label: 'HOT',
      className: 'bg-[#8E202A]/92 text-[#FAF3E8]',
    };
  }
  return null;
}

function ProductImage({
  src,
  alt,
  available,
  eager = false,
  className = '',
}: {
  src: string;
  alt: string;
  available: boolean;
  eager?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center gap-2 bg-[#F1E7DA] dark:bg-[#172B23] text-[#8E7A65] dark:text-[#8FA89B] ${className}`}
      >
        <ShoppingBag className="w-8 h-8 opacity-75" />
        <span className="text-[10px] font-medium tracking-wider uppercase">DICE Merch</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        available
          ? 'group-hover:scale-[1.05] group-focus-visible:scale-[1.05]'
          : 'grayscale-[0.35] opacity-85 group-hover:scale-[1.03]'
      } ${className}`}
    />
  );
}

export function DiceMerchSection({ variant = 'desktop' }: DiceMerchSectionProps) {
  const { isEn } = useLanguage();
  const [data, setData] = useState<DiceMerchResponse | null>(() => clientMerchCache);
  const [isLoading, setIsLoading] = useState<boolean>(() => !clientMerchCache);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const railRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const fetchProducts = useCallback(async (force = false) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await loadDiceMerch(force);
      setData(res);
    } catch {
      setError(
        isEn
          ? 'Could not load official merchandise right now.'
          : 'ไม่สามารถโหลดรายการสินค้าทางการได้ชั่วคราว'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isEn]);

  useEffect(() => {
    if (!clientMerchCache) {
      void fetchProducts(false);
    }
  }, [fetchProducts]);

  const products = data?.products ?? [];
  const artistUrl = data?.artistUrl || DEFAULT_ARTIST_URL;
  const storeUrl = data?.storeUrl || DEFAULT_STORE_URL;

  const filterTabs = useMemo(() => {
    const counts = new Map<DiceMerchCategory, number>();
    for (const p of products) {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    }
    const order: DiceMerchCategory[] = ['photocard', 'album', 'apparel', 'sticker', 'other'];
    const tabs: Array<{ key: FilterKey; label: string; count: number }> = [
      { key: 'all', label: getCategoryLabel('all', isEn), count: products.length },
    ];
    for (const cat of order) {
      const count = counts.get(cat) ?? 0;
      if (count > 0) {
        tabs.push({ key: cat, label: getCategoryLabel(cat, isEn), count });
      }
    }
    return tabs;
  }, [products, isEn]);

  const filteredProducts = useMemo(() => {
    if (activeFilter === 'all') return products;
    return products.filter((p) => p.category === activeFilter);
  }, [products, activeFilter]);

  const updateScrollState = useCallback(() => {
    const el = railRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = railRef.current;
    if (!el) return;
    const onScroll = () => updateScrollState();
    el.addEventListener('scroll', onScroll, { passive: true });
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateScrollState);
      ro.observe(el);
    }
    window.addEventListener('resize', updateScrollState);
    return () => {
      el.removeEventListener('scroll', onScroll);
      ro?.disconnect();
      window.removeEventListener('resize', updateScrollState);
    };
  }, [filteredProducts.length, updateScrollState, variant]);

  const scrollRail = useCallback((direction: 'left' | 'right') => {
    const el = railRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.78));
    el.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  }, []);

  // Mobile standalone app single-row image-only shelf variant
  if (variant === 'mobile') {
    if (error && products.length === 0) return null;
    if (!isLoading && products.length === 0) return null;

    return (
      <section aria-label={isEn ? 'Official DICE Merch' : 'สินค้าทางการของ DICE'} className="space-y-2.5">
        <div className="px-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-bold tracking-tight text-[#1F4234] dark:text-[#FAF4EC] leading-tight">
              {isEn ? 'Official DICE Merch' : 'สินค้าทางการของ DICE'}
            </h2>
            <p className="text-[11px] font-medium text-[#736355] dark:text-[#B5AB99]">
              {isEn ? 'Official Merchandise' : 'สินค้าออฟฟิเชียล'}
            </p>
          </div>
          <a
            href={artistUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#A52B35] dark:text-[#DEC084] min-h-[36px] shrink-0"
          >
            <span>{isEn ? 'Shop all' : 'ไปที่ร้าน'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </a>
        </div>

        {isLoading && products.length === 0 ? (
          <div className="pfd-no-scrollbar flex flex-nowrap items-center gap-3 overflow-x-auto px-4 pb-1">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="shrink-0 w-[154px] aspect-[4/5] rounded-[18px] bg-[#EAE0D2] dark:bg-[#192E25] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div
            ref={railRef}
            className="pfd-no-scrollbar flex flex-nowrap items-center gap-3 overflow-x-auto px-4 pb-1 snap-x snap-mandatory scroll-px-4"
          >
            {products.map((product, idx) => {
              const stamp = getPrimaryStamp(product, isEn);
              return (
                <a
                  key={product.id}
                  href={product.productUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${product.title}${product.priceFormatted ? ` — ${product.priceFormatted}` : ''} — See More`}
                  className="pfd-native-tap pfd-glass-card group relative shrink-0 snap-start w-[154px] aspect-[4/5] rounded-[18px] overflow-hidden block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52B35]"
                >
                  <ProductImage
                    src={product.coverImage}
                    alt={product.title}
                    available={product.available}
                    eager={idx < 4}
                  />
                  {stamp && (
                    <span
                      className={`pointer-events-none absolute top-2 left-2 z-10 px-1.5 py-0.5 text-[9px] font-bold tracking-[0.08em] uppercase rounded-[4px] ${stamp.className}`}
                    >
                      {stamp.label}
                    </span>
                  )}
                  <span className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#0C1813]/45 opacity-0 transition-opacity duration-250 group-hover:opacity-100 group-focus-visible:opacity-100 group-active:opacity-100">
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/88 dark:bg-[#0E1E17]/88 border border-white/80 dark:border-[#DEC084]/40 text-[#1F4234] dark:text-[#FAF4EC] text-[11px] font-bold tracking-wide shadow-lg">
                      <span>See More</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </span>
                  </span>
                </a>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  // Full desktop & responsive single-row horizontal image-only gallery
  return (
    <section
      id="official-merch"
      aria-labelledby="dice-merch-heading"
      className="pfd-cv-section py-10 sm:py-16 border-t border-white/55 dark:border-white/10"
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.35 }}
        className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-5 sm:space-y-6"
      >
        {/* Editorial Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#A52B35] dark:text-[#DEC084]">
              <DiceMark className="w-4 h-4" pips={6} colorful />
              <span>OFFICIAL MERCHANDISE · KETCHUP SHOP</span>
            </p>
            <h2
              id="dice-merch-heading"
              className="text-xl sm:text-3xl font-bold tracking-tight text-[#1F4234] dark:text-[#FAF4EC]"
            >
              {isEn ? 'Official DICE Merchandise' : 'สินค้าทางการของ DICE'}
            </h2>
            <p className="text-sm sm:text-base text-[#62544A] dark:text-[#BEB3A2] leading-[1.6]">
              {isEn ? 'Official Merchandise' : 'สินค้าออฟฟิเชียล'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-end">
            {filteredProducts.length > 0 && (
              <div className="hidden sm:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollRail('left')}
                  disabled={!canScrollLeft}
                  aria-label={isEn ? 'Scroll merchandise left' : 'เลื่อนสินค้าไปทางซ้าย'}
                  className="pfd-glass-btn w-9 h-9 rounded-full inline-flex items-center justify-center text-[#1F4234] dark:text-[#FAF4EC] hover:text-[#A52B35] dark:hover:text-[#DEC084] disabled:opacity-35 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollRail('right')}
                  disabled={!canScrollRight}
                  aria-label={isEn ? 'Scroll merchandise right' : 'เลื่อนสินค้าไปทางขวา'}
                  className="pfd-glass-btn w-9 h-9 rounded-full inline-flex items-center justify-center text-[#1F4234] dark:text-[#FAF4EC] hover:text-[#A52B35] dark:hover:text-[#DEC084] disabled:opacity-35 disabled:cursor-not-allowed transition-all cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <a
              href={artistUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 bg-[#1F4234] hover:bg-[#163226] dark:bg-[#DEC084] dark:hover:bg-[#E7CFA0] text-[#FAF3E8] dark:text-[#0E1A15] text-xs font-semibold rounded-full transition-colors shadow-[0_8px_20px_-10px_rgba(31,66,52,0.45)] whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{isEn ? 'Visit Ketchup Shop' : 'ไปที่ร้าน Ketchup Shop'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Filter Bar — Clean underline typography tabs */}
        {products.length > 0 && (
          <div className="flex items-center justify-between gap-4 border-b border-[#DFD2C0] dark:border-[#D4B77A]/20">
            <div
              role="tablist"
              aria-label={isEn ? 'Filter merchandise by category' : 'กรองสินค้าตามหมวดหมู่'}
              className="pfd-no-scrollbar flex items-center gap-5 sm:gap-7 overflow-x-auto"
            >
              {filterTabs.map((tab) => {
                const isActive = activeFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setActiveFilter(tab.key);
                      railRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
                    }}
                    className={`relative shrink-0 pb-3 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'text-[#A52B35] dark:text-[#DEC084]'
                        : 'text-[#6D5D4F] dark:text-[#ABA08E] hover:text-[#1F4234] dark:hover:text-[#FAF4EC]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="ml-1.5 text-[11px] font-normal opacity-70 tabular-nums">
                      {tab.count}
                    </span>
                    {isActive && (
                      <motion.span
                        layoutId="dice-merch-tab-indicator"
                        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute bottom-0 inset-x-0 h-[2px] bg-[#A52B35] dark:bg-[#DEC084]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <p className="hidden md:block shrink-0 pb-3 text-[11px] font-medium text-[#7C6B5B] dark:text-[#9F9583] tabular-nums">
              {isEn ? `${filteredProducts.length} items` : `${filteredProducts.length} รายการ`}
            </p>
          </div>
        )}

        {/* Loading Skeleton — Single horizontal row */}
        {isLoading && products.length === 0 && (
          <div className="pfd-no-scrollbar flex flex-nowrap gap-3.5 sm:gap-5 overflow-x-auto pb-2">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="shrink-0 w-[210px] sm:w-[250px] lg:w-[270px] aspect-[4/5] rounded-[20px] bg-[#ECE1D2] dark:bg-[#192E25] animate-pulse"
              />
            ))}
          </div>
        )}

        {/* Error State */}
        {!isLoading && error && products.length === 0 && (
          <div className="pfd-xmas-card rounded-[16px] p-8 sm:p-10 text-center space-y-4">
            <p className="text-sm sm:text-base font-semibold text-[#241C18] dark:text-[#F7F1E7]">
              {error}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void fetchProducts(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#A52B35] hover:bg-[#8E202A] text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isEn ? 'Try again' : 'ลองโหลดอีกครั้ง'}</span>
              </button>
              <a
                href={artistUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#B49A65]/50 text-[#1F4234] dark:text-[#DEC084] text-xs font-semibold hover:border-[#A52B35] transition-colors"
              >
                <span>{isEn ? 'Open Ketchup Shop directly' : 'เปิดร้าน Ketchup Shop โดยตรง'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

        {/* Single-Row Horizontal Image-Only Gallery with Hover "See More" */}
        {filteredProducts.length > 0 && (
          <div className="relative group/rail">
            <div
              ref={railRef}
              className="pfd-no-scrollbar flex flex-nowrap items-stretch gap-3.5 sm:gap-5 overflow-x-auto pb-2 snap-x snap-mandatory scroll-px-1"
            >
              {filteredProducts.map((product, idx) => {
                const stamp = getPrimaryStamp(product, isEn);
                return (
                  <a
                    key={product.id}
                    href={product.productUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${product.title}${product.priceFormatted ? ` — ${product.priceFormatted}` : ''} — See More`}
                    className="pfd-xmas-card group relative shrink-0 snap-start w-[210px] sm:w-[250px] lg:w-[272px] aspect-[4/5] rounded-[20px] overflow-hidden block transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52B35]"
                  >
                    {product.badges.includes('NEW') && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 inset-x-0 z-10 h-[3px] pfd-candy-stripe"
                      />
                    )}

                    <ProductImage
                      src={product.coverImage}
                      alt={product.title}
                      available={product.available}
                      eager={idx < 5}
                    />

                    {stamp && (
                      <span
                        className={`pointer-events-none absolute top-3 left-3 z-10 px-2 py-0.5 text-[10px] font-bold tracking-[0.09em] uppercase rounded-[4px] ${stamp.className}`}
                      >
                        {stamp.label}
                      </span>
                    )}

                    {/* Hover / Focus "See More" Glass Overlay */}
                    <span className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#0C1813]/48 opacity-0 transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 group-focus-visible:opacity-100">
                      <span className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white/90 dark:bg-[#0F2019]/90 border border-white/85 dark:border-[#DEC084]/45 text-[#1F4234] dark:text-[#FAF4EC] text-xs sm:text-sm font-bold tracking-wide shadow-[0_14px_32px_-8px_rgba(0,0,0,0.45)] translate-y-2 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-focus-visible:translate-y-0">
                        <span>See More</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
                    </span>
                  </a>
                );
              })}
            </div>

            {/* Floating Edge Arrows on Desktop */}
            {canScrollLeft && (
              <button
                type="button"
                onClick={() => scrollRail('left')}
                aria-label={isEn ? 'Previous items' : 'ดูสินค้าก่อนหน้า'}
                className="hidden sm:flex pfd-liquid-bar absolute left-2.5 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full items-center justify-center text-[#1F4234] dark:text-[#FAF4EC] hover:text-[#A52B35] dark:hover:text-[#DEC084] transition-opacity duration-200 opacity-0 group-hover/rail:opacity-100 focus-visible:opacity-100 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            {canScrollRight && (
              <button
                type="button"
                onClick={() => scrollRail('right')}
                aria-label={isEn ? 'Next items' : 'ดูสินค้าถัดไป'}
                className="hidden sm:flex pfd-liquid-bar absolute right-2.5 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full items-center justify-center text-[#1F4234] dark:text-[#FAF4EC] hover:text-[#A52B35] dark:hover:text-[#DEC084] transition-opacity duration-200 opacity-0 group-hover/rail:opacity-100 focus-visible:opacity-100 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        )}

        {/* Minimal Store Attribution */}
        {products.length > 0 && (
          <div className="flex items-center justify-end pt-1">
            <p className="text-[11px] text-[#756558] dark:text-[#A39887]">
              {isEn ? 'Official source: ' : 'แหล่งข้อมูลอย่างเป็นทางการ: '}
              <a
                href={storeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#1F4234] dark:text-[#DEC084] hover:underline underline-offset-2"
              >
                shop.ketchupofficial.com
              </a>
            </p>
          </div>
        )}
      </motion.div>
    </section>
  );
}
