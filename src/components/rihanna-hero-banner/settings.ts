import {
  collectionDestination, collectionImage, collectionRowFields, selected, translated,
  type ActionSettings, type Choice, type Language, type Switch, type Translation,
} from '../../shared/settings';

export interface HeroSettings extends ActionSettings {
  slides?: unknown;
  autoplay?: Switch;
  width_mode?: Choice;
  content_layout?: Choice;
  overlay_strength?: Choice;
}

export function heroLayout(settings?: HeroSettings) {
  const shade = selected(settings?.overlay_strength);
  return {
    width: selected(settings?.width_mode) === 'contained' ? 'contained' : 'full',
    content: selected(settings?.content_layout) === 'overlay' ? 'overlay' : 'separate',
    shade: shade === 'none' || shade === 'soft' || shade === 'strong' ? shade : 'medium',
  } as const;
}

export interface HeroSlide {
  image: string;
  mobileImage: string;
  focus: 'left' | 'center' | 'right';
  alt: string;
  mobileAlt: string;
  title: string;
  description: string;
  action?: { label: string; href: string };
}

export function readSlides(collection: unknown, lang: Language, base: string, failedImages?: ReadonlySet<string>): HeroSlide[] {
  const slides: HeroSlide[] = [];
  for (const get of collectionRowFields(collection, 'slides')) {
    const text = (key: string) => translated(get(key) as Translation | undefined, lang);
    const desktop = collectionImage(get('image'), lang, base);
    const mobile = collectionImage(get('mobile_image'), lang, base);
    const focus = selected(get('image_focus') as Choice | undefined);
    const title = text('title');
    const description = text('description');
    const label = text('cta_label');
    const href = collectionDestination(get('url'), get('url__type'), base);
    const action = label && href ? { label, href } : undefined;
    const desktopImage = failedImages?.has(desktop.src) ? '' : desktop.src;
    const mobileImage = failedImages?.has(mobile.src) ? '' : mobile.src;
    const image = desktopImage || mobileImage;
    if (image || title || description || action) {
      const alt = (desktopImage && desktop.alt) || (mobileImage && mobile.alt);
      slides.push({
        image, mobileImage, alt, mobileAlt: (mobileImage && mobile.alt) || alt, title, description, action,
        focus: focus === 'left' || focus === 'right' ? focus : 'center',
      });
      if (slides.length === 5) break;
    }
  }
  return slides;
}
