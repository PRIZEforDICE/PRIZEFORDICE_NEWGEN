export type DiceMerchUnit = 'DICE' | 'DICEBLUE' | 'DICERED';

export type DiceMerchCategory = 'photocard' | 'sticker' | 'apparel' | 'album' | 'other';

export interface DiceMerchProduct {
  id: number;
  skuId: string;
  title: string;
  unit: DiceMerchUnit;
  category: DiceMerchCategory;
  price: number;
  priceFormatted: string;
  hasDiscount: boolean;
  discountPrice: number | null;
  discountPriceFormatted: string | null;
  priceFreeText: string;
  badges: string[];
  available: boolean;
  isMemberOnly: boolean;
  memberPrice: number | null;
  coverImage: string;
  productUrl: string;
}

export interface DiceMerchResponse {
  ok: boolean;
  source: string;
  storeUrl: string;
  artistUrl: string;
  fetchedAt: string;
  cached: boolean;
  stale: boolean;
  total: number;
  products: DiceMerchProduct[];
}
