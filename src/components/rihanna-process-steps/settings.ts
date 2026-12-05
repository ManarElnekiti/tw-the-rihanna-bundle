import {
  collectionImage, collectionRowFields, selected, translated,
  type ActionSettings, type Choice, type Language, type Translation,
} from '../../shared/settings';

export interface ProcessStepsSettings extends ActionSettings {
  title?: Translation;
  description?: Translation;
  steps?: unknown;
  preset?: Choice;
  image?: unknown;
}

export function readProcessSteps(
  config: ProcessStepsSettings | undefined, lang: Language, base: string, failedImages?: ReadonlySet<string>,
) {
  const steps: { title: string; description: string }[] = [];
  for (const get of collectionRowFields(config?.steps, 'steps')) {
    const title = translated(get('title') as Translation | undefined, lang);
    if (!title) continue;
    steps.push({ title, description: translated(get('description') as Translation | undefined, lang) });
    if (steps.length === 5) break;
  }
  const media = selected(config?.preset) === 'image' ? collectionImage(config?.image, lang, base) : undefined;
  return {
    title: translated(config?.title, lang),
    description: translated(config?.description, lang),
    steps,
    image: media?.src && !failedImages?.has(media.src) ? media : undefined,
  };
}
