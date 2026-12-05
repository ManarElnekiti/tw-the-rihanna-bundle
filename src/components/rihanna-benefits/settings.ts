import {
  collectionDestination, collectionImage, collectionRowFields, selected, translated,
  type ActionSettings, type Choice, type Language, type Switch, type Translation,
} from '../../shared/settings';

export interface BenefitSettings extends ActionSettings {
  title?: Translation;
  description?: Translation;
  benefits?: unknown;
  preset?: Choice;
  image?: unknown;
  center_header?: Switch;
  glass_cards?: Switch;
}

interface Benefit {
  title: string;
  description: string;
  href: string;
  icon: string;
  image?: ReturnType<typeof collectionImage>;
}

export function readStoreBenefits(
  config: BenefitSettings | undefined, lang: Language, base: string, failedImages?: ReadonlySet<string>,
) {
  const readImage = (value: unknown) => {
    const media = collectionImage(value, lang, base);
    return media.src && !failedImages?.has(media.src) ? media : undefined;
  };
  const benefits: Benefit[] = [];
  for (const get of collectionRowFields(config?.benefits, 'benefits')) {
    const title = translated(get('title') as Translation | undefined, lang);
    if (!title) continue;
    const icon = selected(get('icon') as Choice | undefined);
    benefits.push({
      title,
      description: translated(get('description') as Translation | undefined, lang),
      href: collectionDestination(get('url'), get('url__type'), base),
      icon: typeof icon === 'string' && /^sicon-[a-z0-9_-]+$/.test(icon) ? icon : 'sicon-check',
      image: readImage(get('image')),
    });
    if (benefits.length === 6) break;
  }
  const preset = selected(config?.preset);
  const image = preset === 'image' ? readImage(config?.image) : undefined;
  let layout = 'row';
  if (preset === 'image') layout = image ? 'image' : 'grid';
  else if (preset === 'editorial' || preset === 'grid') layout = preset;
  return { title: translated(config?.title, lang), description: translated(config?.description, lang), layout, image, benefits };
}
