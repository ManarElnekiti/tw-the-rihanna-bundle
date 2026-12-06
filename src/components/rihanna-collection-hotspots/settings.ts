import { collectionRowFields, translated, type ActionSettings, type Language, type Translation } from '../../shared/settings';

export interface CollectionSettings extends ActionSettings {
  title?: Translation;
  description?: Translation;
  image?: unknown;
  points?: unknown;
}

interface CollectionPoint {
  title: string;
  description: string;
  x: number;
  y: number;
}

function percent(input: unknown) {
  const value = typeof input === 'string' && input.trim() ? Number(input) : input;
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 50;
}

export function readCollectionPoints(value: unknown, lang: Language) {
  const points: CollectionPoint[] = [];
  for (const get of collectionRowFields(value, 'points')) {
    const title = translated(get('title') as Translation | undefined, lang);
    const description = translated(get('description') as Translation | undefined, lang);
    if (!title || !description) continue;
    points.push({ title, description, x: percent(get('x')), y: percent(get('y')) });
    if (points.length === 6) break;
  }
  return points;
}
