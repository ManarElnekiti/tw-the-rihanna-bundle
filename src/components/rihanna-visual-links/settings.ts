import { collectionDestination, collectionImage, collectionRowFields, selected, translated, type ActionSettings, type Choice, type Language, type Switch, type Translation } from '../../shared/settings';

export interface CardSettings extends ActionSettings {
  links?: unknown;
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

export function readCards(collection: unknown, lang: Language, base: string) {
  return collectionRowFields(collection, 'links', 'rihanna-visual-links').flatMap(get => {
    const text = (value: unknown) => translated(value as Translation | undefined, lang);
    const { src: image, alt } = collectionImage(get('image'), lang, base);
    const title = text(get('title'));
    const description = text(get('description'));
    const href = collectionDestination(get('url'), get('url__type'), base);
    const cta = href ? text(get('cta_label')) : '';
    return image || title || description || cta ? [{ image, alt, title, description, href, cta }] : [];
  }).slice(0, 8);
}
