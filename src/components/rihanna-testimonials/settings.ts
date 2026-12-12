import {
  collectionImage, collectionRowFields, translated,
  type ActionSettings, type Language, type Switch, type Translation,
} from '../../shared/settings';

export interface TestimonialSettings extends ActionSettings {
  title?: Translation;
  description?: Translation;
  testimonials?: unknown;
  center_header?: Switch;
  autoplay?: Switch;
}

interface Testimonial {
  name: string;
  quote: string;
  context: string;
  avatar: string;
}

export function readTestimonials(collection: unknown, lang: Language, base: string) {
  const items: Testimonial[] = [];
  for (const get of collectionRowFields(collection, 'testimonials', 'rihanna-testimonials')) {
    const text = (key: string) => translated(get(key) as Translation | undefined, lang);
    const name = text('name');
    const quote = text('quote');
    if (!name || !quote) continue;
    items.push({ name, quote, context: text('context'), avatar: collectionImage(get('avatar'), lang, base).src });
    if (items.length === 12) break;
  }
  return items;
}
