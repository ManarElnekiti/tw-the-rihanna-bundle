import { collectionDestination, collectionRowFields, selected, translated, webUrl, type ActionSettings, type Choice, type Language, type Translation } from '../../shared/settings';

export interface CollectionSettings extends ActionSettings {
  image?: unknown;
  points?: unknown;
  action_url__type?: Choice;
}

interface CollectionPoint {
  productId: number | undefined;
  title: string;
  x: number;
  y: number;
}

function percent(input: unknown) {
  const value = typeof input === 'string' && input.trim() ? Number(input) : input;
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 50;
}

function positiveProductId(id: unknown) {
  const number = typeof id === 'string' && /^\d+$/.test(id.trim()) ? Number(id) : id;
  return typeof number === 'number' && Number.isSafeInteger(number) && number > 0 ? number : undefined;
}

function productSelection(raw: unknown, lang: Language) {
  const selection = Array.isArray(raw) ? raw[0] : raw;
  const option = selection && typeof selection === 'object'
    ? selection as { id?: unknown; value?: unknown; name?: Translation; label?: Translation } : undefined;
  const id = option ? option.id ?? option.value : selection;
  return { productId: positiveProductId(id), title: translated(option?.name ?? option?.label, lang) };
}

// The bundle SDK resolves the native product selection into a storefront URL
// and removes the source field. Recover the ID from recognized store routes.
function linkedProductId(href: string, base: string) {
  const target = new URL(href);
  const match = target.pathname.match(/\/(?:redirect\/products\/|p)(\d+)\/?$/);
  if (!match) return;
  type Storefront = { url?: { get?(path: string): string } };
  const host = window as Window & { Salla?: Storefront; salla?: Storefront };
  const root = webUrl(host.Salla?.url?.get?.('') || host.salla?.url?.get?.(''), base);
  const store = new URL(root || base);
  if (target.origin !== store.origin) return;
  // Several merchants can share a salla.sa hostname, each under its own path.
  if (root && store.hostname === 'salla.sa' && !target.pathname.startsWith(store.pathname.replace(/\/?$/, '/'))) return;
  return positiveProductId(match[1]);
}

export function readCollectionGroup(config: CollectionSettings | undefined, lang: Language, base: string) {
  const raw = config?.action_url;
  const selection = productSelection(raw, lang);
  const source = selected(config?.action_url__type) ?? (selection.productId ? 'products' : undefined);
  const href = collectionDestination(selection.productId ?? raw, source, base);
  if (!href) return;
  const productId = selection.productId ?? linkedProductId(href, base);
  const label = translated(config?.action_label, lang);
  if (productId || label) return { productId, title: selection.title, href, label };
}

export function readCollectionPoints(value: unknown, lang: Language) {
  const points: CollectionPoint[] = [];
  for (const get of collectionRowFields(value, 'points')) {
    const raw = get('product');
    const product = productSelection(raw, lang);
    // Named templates saved before the product picker still have item titles.
    const title = raw === undefined ? translated(get('title') as Translation | undefined, lang) : product.title;
    if (!product.productId && (raw !== undefined || !title)) continue;
    points.push({ productId: product.productId, title, x: percent(get('x')), y: percent(get('y')) });
    if (points.length === 6) break;
  }
  return points;
}
