import { designTokens, hex, parseColor, readable, type RGB, type SectionDesign } from '../../shared/section-design';
import { productSelection } from '../../shared/catalog-product';
import {
  collectionRowFields, enabled, selected, translated, type ActionSettings, type Choice,
  type Language, type Switch, type Translation,
} from '../../shared/settings';

const attributeNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
export const comparisonTitle = { ar: 'مقارنة المنتجات', en: 'Product comparison' };
type AttributeNumber = typeof attributeNumbers[number];
type ComparisonLayout = 'classic' | 'editorial' | 'cards';

export type ComparisonSettings = ActionSettings & Partial<Record<`attribute_${AttributeNumber}`, Translation>> & {
  title?: Translation | null;
  center_title?: Switch;
  center_card_values?: Switch;
  attribute_count?: Choice | number;
  layout?: Choice;
  products?: unknown;
  featured_product?: unknown;
};

export function comparisonPalette(host: HTMLElement, dark: boolean, design: SectionDesign, layout: ComparisonLayout) {
  const theme = designTokens(host, dark, design, { iconColor: '#8b4156' });
  if (layout !== 'editorial') return theme;
  const surface = parseColor(theme['--rb-surface'])!;
  // Only near-white backgrounds need room below white for a visible panel.
  const tint = Math.max(0, Math.min(...surface) - 239);
  const section = surface.map(channel => channel - tint) as RGB;
  const panel = surface.map(channel => Math.min(255, channel + 18)) as RGB;
  const titleInk = readable(parseColor(theme['--rb-heading'])!, section);
  for (const role of ['--rb-heading', '--rb-copy', '--rb-link', '--rb-icon', '--rb-outline'] as const) {
    theme[role] = hex(readable(parseColor(theme[role])!, panel));
  }
  const band = panel.map((channel, i) => Math.round(channel * .7 + section[i] * .3)) as RGB;
  return {
    ...theme, '--rb-surface': hex(panel), '--comparison-section': hex(section), '--comparison-title-ink': hex(titleInk),
    '--comparison-band': hex(band),
    '--comparison-band-heading': hex(readable(parseColor(theme['--rb-heading'])!, band)),
    '--comparison-band-copy': hex(readable(parseColor(theme['--rb-copy'])!, band)),
  };
}

// Keep an explicitly blank translation blank, while allowing a missing locale to fall back.
function optionalLabel(text: Translation | null | undefined, lang: Language) {
  const local = text && typeof text === 'object' ? text[lang] : undefined;
  return translated(local ?? text ?? undefined, lang);
}

export function readComparison(settings: ComparisonSettings | undefined, lang: Language) {
  const title = settings?.title === undefined ? comparisonTitle[lang] : optionalLabel(settings.title, lang);
  const centerTitle = enabled(settings?.center_title ?? false);
  const count = settings?.attribute_count;
  const limit = typeof count === 'number' ? count : selected(count);
  const activeNumbers = /^(?:[0-9]|10)$/.test(String(limit)) ? attributeNumbers.slice(0, Number(limit)) : [];
  const choice = selected(settings?.layout);
  const layout: ComparisonLayout = choice === 'editorial' || choice === 'cards' ? choice : 'classic';
  const centerCardValues = layout === 'cards' && enabled(settings?.center_card_values ?? false);
  const columns: { id: number; values: string[] }[] = [];
  for (const get of collectionRowFields(settings?.products, 'products')) {
    const { productId } = productSelection(get('product'), lang);
    if (!productId || columns.some(column => column.id === productId)) continue;
    const values = activeNumbers.map(n => translated(get(`value_${n}`) as Translation | undefined, lang));
    columns.push({ id: productId, values });
    if (columns.length === 4) break;
  }

  const attributes = activeNumbers.map((n, index) => ({
    index, label: optionalLabel(settings?.[`attribute_${n}`], lang),
  })).filter(({ index }) => columns.some(column => column.values[index]));
  const requestedId = layout === 'cards' ? productSelection(settings?.featured_product, lang).productId : undefined;
  const featuredProductId = columns.find(column => column.id === requestedId)?.id;
  return { title, centerTitle, centerCardValues, layout, columns, attributes, featuredProductId };
}
