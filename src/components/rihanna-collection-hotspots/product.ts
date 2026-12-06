import { webUrl, type Language } from '../../shared/settings';

export interface HotspotProduct {
  name: string;
  price: string;
  url: string;
}

interface ProductData {
  id?: number | string;
  name?: string;
  url?: string;
  currency?: string;
  price?: number | string | null;
  sale_price?: number | string | null;
  starting_price?: number | string | null;
  is_on_sale?: boolean;
  status?: string;
}

interface ProductResponse extends ProductData {
  data?: ProductResponse;
}

interface StorefrontSdk {
  product?: { getDetails(id: number): Promise<ProductResponse> };
  money?(value: number | { amount: number; currency: string }): string;
  config?: { get(key: string): unknown };
}

function amount(value: unknown) {
  if (typeof value !== 'number' && !(typeof value === 'string' && value.trim())) return;
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : undefined;
}

function productPrice(product: ProductData, sdk: StorefrontSdk, lang: Language) {
  const starting = amount(product.starting_price);
  const sale = product.is_on_sale ? amount(product.sale_price) : undefined;
  const current = starting ?? sale ?? amount(product.price);
  if (current === undefined) return '';
  if (current === 0 && sdk.config?.get('store.settings.product.show_price_as_dash') === true) return '–';

  let currency = typeof product.currency === 'string' && /^[a-z]{3}$/i.test(product.currency)
    ? product.currency.toUpperCase() : '';
  let formatted = '';
  try {
    const money = sdk.money?.(currency ? { amount: current, currency } : current);
    if (typeof money === 'string') {
      // The Saudi riyal icon may be returned as markup; keep the card's price plain text.
      if (money.includes('sicon-sar') && !currency) currency = 'SAR';
      if (!/[<>&]/.test(money)) formatted = money.trim();
    }
  } catch { /* The local preview may only implement the catalogue module. */ }
  if (!formatted && currency) {
    formatted = new Intl.NumberFormat(lang, { style: 'currency', currency }).format(current);
  }
  if (!formatted || starting === undefined) return formatted;
  return (lang === 'ar' ? 'ابتداءً من ' : 'From ') + formatted;
}

export async function loadHotspotProduct(id: number, lang: Language, base: string): Promise<HotspotProduct | undefined> {
  if (!Number.isSafeInteger(id) || id <= 0 || typeof window === 'undefined') return;
  const host = window as Window & { Salla?: StorefrontSdk; salla?: StorefrontSdk };
  const sdk = host.Salla?.product?.getDetails ? host.Salla : host.salla;
  if (!sdk?.product?.getDetails) return;
  try {
    const response = await sdk.product.getDetails(id);
    const product = response?.data?.data ?? response?.data ?? response;
    if (Number(product?.id) !== id || product.status === 'hidden') return;
    const name = typeof product.name === 'string' ? product.name.trim() : '';
    const url = webUrl(product.url, base);
    if (!name || !url || product.url?.trim().startsWith('#')) return;
    return { name, price: productPrice(product, sdk, lang), url };
  } catch {
    return;
  }
}
