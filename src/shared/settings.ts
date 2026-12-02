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

export function translated(input: Translation | undefined, lang: Language) {
  if (typeof input === 'string') return input.trim();
  for (const locale of [lang, lang === 'ar' ? 'en' : 'ar'] as const) {
    const value = input?.[locale];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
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
    return webUrl(host.Salla?.url?.get(value) || '/' + value, base);
  }
  return webUrl(value, base);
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
