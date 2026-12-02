import { actionUrl, selected, translated, webUrl, type ActionSettings, type Choice, type Language, type Switch, type Translation } from '../../shared/settings';

export interface CardSettings extends ActionSettings {
  links?: unknown;
  eyebrow?: Translation;
  title?: Translation;
  description?: Translation;
  center_header?: Switch;
  preset?: Choice;
  display_mode?: Choice;
  mobile_cards?: Choice;
  mini_horizontal_columns?: Choice;
  autoplay?: Switch;
}

const railPresets = ['compact-media', 'portrait-collection', 'landscape-overlay'];
const presets = [...railPresets, 'mini-horizontal-cards', 'editorial-list', 'editorial-landscape', 'mosaic'];

export function cardLayout(settings: CardSettings, count: number) {
  const requested = selected(settings.preset) || 'compact-media';
  const validMosaic = requested !== 'mosaic' || count === 6 || count === 8;
  const preset = presets.includes(requested) && validMosaic ? requested : 'compact-media';
  const rail = count > 1 && validMosaic && railPresets.includes(preset) && selected(settings.display_mode) === 'rail';
  return { preset, rail };
}

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

function firstValue(value: unknown) {
  const item = Array.isArray(value) ? value[0] : value;
  return record(item).value ?? item;
}

function destination(raw: unknown, type: unknown, base: string) {
  // Live renders supply the URL. Saved template rows may still contain the native picker selection.
  const source = firstValue(type);
  const value = firstValue(record(raw).url ?? raw);
  if (source === 'custom' || !source) {
    const url = actionUrl(value, base);
    // The preview SDK can resolve a cleared native picker to an empty redirect.
    return /\/redirect\/[a-z_]+\/(?:null|undefined)?\/?(?:[?#].*)?$/i.test(url) ? '' : url;
  }
  if (source === 'offers_link' || source === 'brands_link' || source === 'blog_link') {
    return actionUrl(source.replace('_link', ''), base);
  }
  if (typeof source === 'string' && ['products', 'categories', 'brands', 'pages', 'blog_articles', 'blog_categories'].includes(source)
      && (typeof value === 'string' || typeof value === 'number') && /^[a-zA-Z0-9_-]+$/.test(String(value))) {
    return actionUrl('redirect/' + source + '/' + value, base);
  }
  return '';
}

export function readCards(collection: unknown, lang: Language, base: string) {
  const rows = Array.isArray(collection) ? collection : record(collection).links;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap(raw => {
    const row = record(raw);
    const nested = record(row.links);
    const get = (key: string) => row[key] ?? row['links.' + key] ?? nested[key];
    const text = (value: unknown) => translated(value as Translation | undefined, lang);
    const media = get('image');
    const obj = record(media);
    const src = typeof media === 'string' ? media : obj.url || obj.src || obj.original;
    const image = typeof src === 'string' && !src.trim().startsWith('#') ? webUrl(src, base) : '';
    const title = text(get('title'));
    const description = text(get('description'));
    const href = destination(get('url'), get('url__type'), base);
    const cta = href ? text(get('cta_label')) : '';
    return image || title || description || cta ? [{ image, alt: text(obj.alt), title, description, href, cta }] : [];
  }).slice(0, 8);
}
