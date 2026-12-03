import {
  collectionDestination, collectionImage, collectionRowFields, selected, translated,
  type ActionSettings, type Choice, type Language, type Switch, type Translation,
} from '../../shared/settings';

export interface HeroSettings extends ActionSettings {
  slides?: unknown;
  autoplay?: Switch;
  width_mode?: Choice;
  content_layout?: Choice;
}

export function heroLayout(settings?: HeroSettings) {
  return {
    width: selected(settings?.width_mode) === 'contained' ? 'contained' : 'full',
    content: selected(settings?.content_layout) === 'overlay' ? 'overlay' : 'separate',
  } as const;
}

export interface HeroSlide {
  image: string;
  mobileImage: string;
  alt: string;
  title: string;
  description: string;
  action?: { label: string; href: string };
}

export function readSlides(collection: unknown, lang: Language, base: string): HeroSlide[] {
  const slides: HeroSlide[] = [];
  for (const get of collectionRowFields(collection, 'slides')) {
    const text = (key: string) => translated(get(key) as Translation | undefined, lang);
    const desktop = collectionImage(get('image'), lang, base);
    const mobile = collectionImage(get('mobile_image'), lang, base);
    const title = text('title');
    const description = text('description');
    const label = text('cta_label');
    const href = collectionDestination(get('url'), get('url__type'), base);
    const action = label && href ? { label, href } : undefined;
    const image = desktop.src || mobile.src;
    if (image || title || description || action) {
      const alt = (desktop.src && desktop.alt) || (mobile.src && mobile.alt);
      slides.push({ image, mobileImage: mobile.src, alt, title, description, action });
      if (slides.length === 5) break;
    }
  }
  return slides;
}
