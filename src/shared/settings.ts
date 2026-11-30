export type Language = 'ar' | 'en';
export type Translation = string | Partial<Record<Language, string>>;
export type Choice = string | { value: string } | Array<string | { value: string }>;

export function selected(input?: Choice) {
  const value = Array.isArray(input) ? input[0] : input;
  return typeof value === 'string' ? value : value?.value;
}

export function translated(input: Translation | undefined, lang: Language) {
  if (typeof input === 'string') return input.trim();
  return input?.[lang]?.trim() || input?.[lang === 'ar' ? 'en' : 'ar']?.trim() || '';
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

export function storeIdentity() {
  type Store = { name?: Translation; logo?: string };
  type SallaHost = { Salla?: { config?: { get?: (key: string) => Store | undefined } } };
  return (window as Window & SallaHost).Salla?.config?.get?.('store');
}
