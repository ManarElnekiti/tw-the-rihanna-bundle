import {
  collectionImage, collectionRowFields, selected, translated,
  type ActionSettings, type Choice, type Language, type Switch, type Translation,
} from '../../shared/settings';

export interface StoryMetricsSettings extends ActionSettings {
  preset?: Choice;
  eyebrow?: Translation;
  title?: Translation;
  description?: Translation;
  image?: unknown;
  secondary_image?: unknown;
  metrics?: unknown;
  center_mobile?: Switch;
  center_header?: Switch;
  count_up?: Switch;
}

export function readStoryMetrics(
  config: StoryMetricsSettings | undefined, lang: Language, base: string, failedImages?: ReadonlySet<string>,
) {
  const readImage = (value: unknown) => {
    const image = collectionImage(value, lang, base);
    return image.src && !failedImages?.has(image.src) ? image : undefined;
  };
  const preset = selected(config?.preset);
  const image = preset === 'composition' ? readImage(config?.image) : undefined;
  const metrics: { label: string; value: string; suffix: string }[] = [];
  for (const get of collectionRowFields(config?.metrics, 'metrics')) {
    const raw = get('value');
    const value = typeof raw === 'number' && Number.isFinite(raw) ? String(raw) : translated(raw as Translation | undefined, lang);
    const label = translated(get('label') as Translation | undefined, lang);
    if (!value || !label) continue;
    metrics.push({ label, value, suffix: translated(get('suffix') as Translation | undefined, lang) });
    if (metrics.length === 4) break;
  }
  return {
    layout: image ? 'composition' : preset === 'metrics' ? 'metrics' : 'story',
    image,
    secondaryImage: image ? readImage(config?.secondary_image) : undefined,
    eyebrow: translated(config?.eyebrow, lang),
    title: translated(config?.title, lang),
    description: translated(config?.description, lang),
    metrics,
  } as const;
}
