import { webUrl, type Language } from '../../shared/settings';

export interface HotspotProduct {
  name: string;
  price: string;
  url: string;
  regularPrice?: string;
  discountPercent?: number;
  rating?: { value: number; count: number };
}

interface ProductData {
  id?: number | string;
  name?: string;
  url?: string;
  currency?: string;
  price?: number | string | null;
  sale_price?: number | string | null;
  regular_price?: number | string | null;
  starting_price?: number | string | null;
  is_on_sale?: boolean;
  rating?: { stars?: number | string; count?: number | string } | null;
  status?: string;
}

interface ProductResponse extends ProductData {
  data?: ProductResponse;
}

interface StorefrontSdk {
  onReady?(): Promise<unknown>;
  product?: { getDetails(id: number): Promise<ProductResponse> };
  money?(value: number | { amount: number; currency: string }): string;
  config?: { get(key: string): unknown };
}

function amount(value: unknown) {
  if (typeof value !== 'number' && !(typeof value === 'string' && value.trim())) return;
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : undefined;
}

function formatPrice(value: number, code: ProductData['currency'], sdk: StorefrontSdk, lang: Language) {
  let currency = typeof code === 'string' && /^[a-z]{3}$/i.test(code) ? code.toUpperCase() : '';
  let formatted = '';
  try {
    const money = sdk.money?.(currency ? { amount: value, currency } : value);
    if (typeof money === 'string') {
      // The Saudi riyal icon may be returned as markup; keep the card's price plain text.
      if (money.includes('sicon-sar') && !currency) currency = 'SAR';
      if (!/[<>&]/.test(money)) formatted = money.trim();
    }
  } catch { /* The local preview may only implement the catalogue module. */ }
  if (!formatted && currency) {
    formatted = new Intl.NumberFormat(lang, { style: 'currency', currency }).format(value);
  }
  return formatted;
}

function productPricing(product: ProductData, sdk: StorefrontSdk, lang: Language):
    Pick<HotspotProduct, 'price' | 'regularPrice' | 'discountPercent'> {
  const starting = amount(product.starting_price);
  const sale = product.is_on_sale ? amount(product.sale_price) : undefined;
  const current = starting ?? sale ?? amount(product.price);
  if (current === undefined) return { price: '' };
  if (current === 0 && sdk.config?.get('store.settings.product.show_price_as_dash') === true) return { price: '–' };

  const price = formatPrice(current, product.currency, sdk, lang);
  if (!price) return { price };
  // The minimum variant price and the product's regular price may belong to different SKUs.
  if (starting !== undefined) return { price: (lang === 'ar' ? 'ابتداءً من ' : 'From ') + price };
  const regular = amount(product.regular_price);
  if (!product.is_on_sale || regular === undefined || regular <= current) return { price };
  const regularPrice = formatPrice(regular, product.currency, sdk, lang);
  const discountPercent = (regular - current) / regular * 100;
  return { price, regularPrice, discountPercent };
}

export async function loadHotspotProduct(id: number, lang: Language, base: string): Promise<HotspotProduct | undefined> {
  if (!Number.isSafeInteger(id) || id <= 0 || typeof window === 'undefined') return;
  const host = window as Window & { Salla?: StorefrontSdk; salla?: StorefrontSdk };
  try {
    const bootstrap = host.Salla?.onReady ? host.Salla : host.salla;
    if (bootstrap?.onReady) await bootstrap.onReady();
    const sdk = host.Salla?.product?.getDetails ? host.Salla : host.salla;
    if (!sdk?.product?.getDetails) return;
    const response = await sdk.product.getDetails(id);
    const product = response?.data?.data ?? response?.data ?? response;
    if (Number(product?.id) !== id || product.status === 'hidden') return;
    const name = typeof product.name === 'string' ? product.name.trim() : '';
    const url = webUrl(product.url, base);
    if (!name || !url || product.url?.trim().startsWith('#')) return;
    const result: HotspotProduct = { name, url, ...productPricing(product, sdk, lang) };
    const stars = amount(product.rating?.stars), count = amount(product.rating?.count);
    if (stars !== undefined && stars > 0 && stars <= 5 && count && Number.isSafeInteger(count)) {
      result.rating = { value: stars, count };
    }
    return result;
  } catch {
    return;
  }
}
