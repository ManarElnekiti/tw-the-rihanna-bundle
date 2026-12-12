import {
  collectionImage, collectionRowFields, selected, translated,
  type ActionSettings, type Choice, type Language, type Switch, type Translation,
} from '../../shared/settings';

export interface StoryMetricsSettings extends ActionSettings {
  preset?: Choice;
  eyebrow?: Translation;
  title?: Translation | null;
  description?: Translation;
  image?: unknown;
  metrics?: unknown;
  center_mobile?: Switch;
  center_header?: Switch;
  count_up?: Switch;
}

export function readStoryMetrics(
  config: StoryMetricsSettings | undefined, lang: Language, base: string, failedImages?: ReadonlySet<string>,
) {
  const preset = selected(config?.preset);
  // A cleared heading must not pick up a saved title from another language.
  const title = typeof config?.title === 'string' ? config.title : config?.title?.[lang];
  const upload = preset === 'composition' ? collectionImage(config?.image, lang, base) : undefined;
  const image = upload?.src && !failedImages?.has(upload.src) ? upload : undefined;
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
    eyebrow: translated(config?.eyebrow, lang),
    title: typeof title === 'string' ? title.trim() : '',
    description: translated(config?.description, lang),
    metrics,
  } as const;
}
