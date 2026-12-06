import { collectionDestination, collectionRowFields, translated, type ActionSettings, type Language, type Translation } from '../../shared/settings';

export interface CollectionSettings extends ActionSettings {
  title?: Translation;
  description?: Translation;
  image?: unknown;
  points?: unknown;
  action_url__type?: unknown;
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

function productSelection(raw: unknown, lang: Language) {
  const selection = Array.isArray(raw) ? raw[0] : raw;
  const option = selection && typeof selection === 'object'
    ? selection as { id?: unknown; value?: unknown; name?: Translation; label?: Translation } : undefined;
  const id = option ? option.id ?? option.value : selection;
  const number = typeof id === 'string' && /^\d+$/.test(id.trim()) ? Number(id) : id;
  const productId = typeof number === 'number' && Number.isSafeInteger(number) && number > 0 ? number : undefined;
  return { productId, title: translated(option?.name ?? option?.label, lang) };
}

export function readCollectionAction(config: CollectionSettings | undefined, lang: Language, base: string) {
  const label = translated(config?.action_label, lang);
  if (!label) return;
  const raw = config?.action_url;
  // The group's picker supports product or custom URL. Bare selected product IDs can
  // also arrive without the source after a template has been serialized.
  const id = productSelection(raw, lang).productId;
  const source = config?.action_url__type ?? (id ? 'products' : undefined);
  const href = collectionDestination(id ?? raw, source, base);
  return href ? { label, href } : undefined;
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
