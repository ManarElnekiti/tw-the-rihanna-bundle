import { designTokens, hex, parseColor, readable, type SectionDesign } from '../../shared/section-design';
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
  const shades = dark
    ? { oddRow: '#2b2b2b', evenRow: '#333333', oddLabel: '#323232', evenLabel: '#3a3a3a' }
    : { oddRow: '#f8f8f8', evenRow: '#f1f1f1', oddLabel: '#f2f2f2', evenLabel: '#ebebeb' };
  // The even shades are the lower-contrast backgrounds for readable text in both modes.
  return {
    ...theme,
    '--comparison-odd-row': shades.oddRow, '--comparison-even-row': shades.evenRow,
    '--comparison-odd-label': shades.oddLabel, '--comparison-even-label': shades.evenLabel,
    '--comparison-row-copy': hex(readable(parseColor(theme['--rb-copy'])!, parseColor(shades.evenRow)!)),
    '--comparison-label-ink': hex(readable(parseColor(theme['--rb-heading'])!, parseColor(shades.evenLabel)!)),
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
