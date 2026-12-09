import { productSelection } from '../../shared/catalog-product';
import { collectionRowFields, selected, translated, type ActionSettings, type Choice, type Language, type Translation } from '../../shared/settings';

const attributeNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
type AttributeNumber = typeof attributeNumbers[number];
type ComparisonLayout = 'classic' | 'editorial' | 'cards';

export type ComparisonSettings = ActionSettings & Partial<Record<`attribute_${AttributeNumber}`, Translation>> & {
  title?: Translation;
  layout?: Choice;
  products?: unknown;
  featured_product?: unknown;
};

export function readComparison(settings: ComparisonSettings | undefined, lang: Language) {
  const title = translated(settings?.title, lang) || (lang === 'ar' ? 'مقارنة المنتجات' : 'Product comparison');
  const choice = selected(settings?.layout);
  const layout: ComparisonLayout = choice === 'editorial' || choice === 'cards' ? choice : 'classic';
  const columns: { id: number; values: string[] }[] = [];
  for (const get of collectionRowFields(settings?.products, 'products')) {
    const { productId } = productSelection(get('product'), lang);
    if (!productId || columns.some(column => column.id === productId)) continue;
    const values = attributeNumbers.map(n => translated(get(`value_${n}`) as Translation | undefined, lang));
    columns.push({ id: productId, values });
    if (columns.length === 4) break;
  }

  const attributes = attributeNumbers.map((n, index) => ({
    index, label: translated(settings?.[`attribute_${n}`], lang),
  })).filter(({ index, label }) => label && columns.some(column => column.values[index]));
  const requestedId = layout === 'cards' ? productSelection(settings?.featured_product, lang).productId : undefined;
  const featuredProductId = columns.find(column => column.id === requestedId)?.id;
  return { title, layout, columns, attributes, featuredProductId };
}
