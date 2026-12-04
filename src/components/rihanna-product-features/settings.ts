import {
  collectionImage, collectionRowFields, selected, translated,
  type ActionSettings, type Choice, type Language, type Translation,
} from '../../shared/settings';

export interface ProductFeatureSettings extends ActionSettings {
  title?: Translation;
  description?: Translation;
  image?: unknown;
  features?: unknown;
  preset?: Choice;
  image_focus?: Choice;
}

interface Feature {
  image?: ReturnType<typeof collectionImage>;
  title: string;
  description: string;
}

export function readProductFeatures(
  settings: ProductFeatureSettings | undefined, lang: Language, base: string, failedImages?: ReadonlySet<string>,
) {
  const readImage = (value: unknown) => {
    const image = collectionImage(value, lang, base);
    return image.src && !failedImages?.has(image.src) ? image : undefined;
  };
  const features: Feature[] = [];
  for (const get of collectionRowFields(settings?.features, 'features')) {
    const image = readImage(get('image'));
    const title = translated(get('title') as Translation | undefined, lang);
    const description = translated(get('description') as Translation | undefined, lang);
    if (!image && !title && !description) continue;
    features.push({ image, title, description });
    if (features.length === 4) break;
  }
  const preset = selected(settings?.preset);
  const layout = preset === 'media-start-grid' || preset === 'media-start-list' ? preset : 'centered-features';
  const focus = selected(settings?.image_focus);
  return {
    layout,
    focus: focus === 'left' || focus === 'right' ? focus : 'center',
    title: translated(settings?.title, lang),
    description: translated(settings?.description, lang),
    image: readImage(settings?.image),
    features,
  } as const;
}
