/// <reference types="vite/client" />
export type Language = 'ar' | 'en';
export type Translation = string | Partial<Record<Language, string>>;
export type Choice = string | { value: string } | Array<string | { value: string }>;

export type Switch = boolean | 'true' | 'false';

export function enabled(value?: Switch) {
  return value !== false && value !== 'false';
}

export function selected(input?: Choice) {
  const value = Array.isArray(input) ? input[0] : input;
  return typeof value === 'string' ? value : value?.value;
}

export function imageFocus(input?: Choice) {
  const position = selected(input);
  return position === 'left' || position === 'right' ? position : 'center';
}

// A missing locale can use a single-language record. A deliberately empty string stays empty.
export function translated(input: Translation | null | undefined, lang: Language) {
  const value = typeof input === 'string' ? input : input?.[lang] ?? input?.[lang === 'ar' ? 'en' : 'ar'];
  return typeof value === 'string' ? value.trim() : '';
}

// The local editor replaces blank translations with the other language before rendering.
function previewFields(component: string) {
  if (!globalThis.document?.documentElement.hasAttribute('data-rihanna-language-preview')) return;
  try {
    const name = component.substring(component.indexOf('rihanna-'));
    return JSON.parse(localStorage.getItem('form-builder::data_' + name) || 'null');
  } catch { /* Keep the supplied text if editor storage is unavailable. */ }
}

export function optionalText(input: Translation | null | undefined, lang: Language, component: string, field: string) {
  let value = typeof input === 'string' ? input : input?.[lang];
  if (import.meta.env.DEV && typeof input === 'string' && input) {
    const saved = previewFields(component)?.[field];
    if (saved?.[lang === 'ar' ? 'en' : 'ar'] === input) value = saved[lang];
  }
  return typeof value === 'string' ? value.trim() : '';
}

export function sectionCopy(
  config: { title?: Translation | null; description?: Translation | null } | undefined,
  lang: Language, component: string,
) {
  return {
    title: optionalText(config?.title, lang, component, 'title'),
    description: optionalText(config?.description, lang, component, 'description'),
  };
}

export interface ActionSettings {
  action_label?: Translation;
  action_url?: string;
}

export function webUrl(input: unknown, base: string) {
  if (typeof input !== 'string') return '';
  const value = input.trim();
  if (!/^(https?:\/\/|\/(?!\/)|#[^\s])/i.test(value) || value.includes('\\')) return '';
  try {
    const url = new URL(value, base);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

// A named template can be rendered using only field.value. Store-relative Salla
// destinations follow the current merchant and locale when a template is reused.
export function actionUrl(value: unknown, base: string) {
  if (typeof value === 'string' && /^(?:redirect\/[a-z_]+\/[a-zA-Z0-9_-]+|offers|brands|blog)$/.test(value)) {
    const host = window as Window & { Salla?: { url?: { get: (path: string) => string } } };
    value = host.Salla?.url?.get(value) || '/' + value;
  }
  const url = webUrl(value, base);
  // The preview SDK can resolve a cleared native picker to an empty redirect.
  return /\/redirect\/[a-z_]+\/(?:null|undefined)?\/?(?:[?#].*)?$/i.test(url) ? '' : url;
}

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

// Live, saved-template and nested rows all expose the same merchant fields.
export function collectionRowFields(collection: unknown, name: string, component?: string) {
  const rows = Array.isArray(collection) ? collection : record(collection)[name];
  if (!Array.isArray(rows)) return [];
  const saved = import.meta.env.DEV && component ? previewFields(component)?.[name] : undefined;
  return rows.map((raw, index) => {
    const row = record(raw);
    const payload = row[name];
    const nested = record(Array.isArray(payload) ? payload[0] : payload);
    return (key: string) => {
      const field = name + '.' + key;
      // An explicitly cleared editor field takes precedence over an older unscoped value.
      const value = Object.hasOwn(row, field) ? row[field] : Object.hasOwn(row, key) ? row[key] : nested[key];
      if (import.meta.env.DEV && saved && typeof value === 'string' && value) {
        const original = saved[index]?.[field] ?? saved[index]?.[key];
        if (original?.ar === value || original?.en === value) return original;
      }
      return value;
    };
  });
}

export function collectionImage(media: unknown, lang: Language, base: string) {
  const upload = Array.isArray(media) ? media[0] : media;
  const obj = record(upload);
  const src = typeof upload === 'string' ? upload : obj.url || obj.src || obj.original;
  return {
    src: typeof src === 'string' && !src.trim().startsWith('#') ? webUrl(src, base) : '',
    alt: translated(obj.alt as Translation | undefined, lang),
  };
}

function firstValue(value: unknown) {
  const item = Array.isArray(value) ? value[0] : value;
  return record(item).value ?? item;
}

export function collectionDestination(raw: unknown, type: unknown, base: string) {
  // Live renders supply the URL. Saved template rows may still contain the native picker selection.
  const source = firstValue(type);
  const entry = Array.isArray(raw) ? raw[0] : raw;
  let value = firstValue(record(entry).url ?? entry);
  if (source === 'offers_link' || source === 'brands_link' || source === 'blog_link') {
    return actionUrl(source.replace('_link', ''), base);
  }
  if (source && source !== 'custom') {
    if (typeof source !== 'string' || !['products', 'categories', 'brands', 'pages', 'blog_articles', 'blog_categories'].includes(source)) return '';
    if ((typeof value === 'string' || typeof value === 'number') && /^[a-zA-Z0-9_-]+$/.test(String(value))) {
      value = 'redirect/' + source + '/' + value;
    }
  }
  return actionUrl(value, base);
}

export type LogoImage = string | { url?: string; original?: string };

export function logoUrl(input: LogoImage | undefined, base: string) {
  const src = typeof input === 'string' ? input : input?.url || input?.original;
  return src && !src.trim().startsWith('#') ? webUrl(src, base) : '';
}

export interface Store {
  url?: string;
  name?: Translation;
  logo?: LogoImage;
  contacts?: Partial<Record<'whatsapp' | 'phone' | 'mobile' | 'email', string>>;
  social?: { whatsapp?: string };
}

export function storeConfig() {
  type SallaHost = { Salla?: { config?: { get?: (key: string) => Store | undefined } } };
  return (window as Window & SallaHost).Salla?.config?.get?.('store');
}
