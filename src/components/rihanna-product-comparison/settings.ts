import { productSelection } from '../../shared/catalog-product';
import { collectionRowFields, translated, type ActionSettings, type Language, type Translation } from '../../shared/settings';

const attributeNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
type AttributeNumber = typeof attributeNumbers[number];

export type ComparisonSettings = ActionSettings & Partial<Record<`attribute_${AttributeNumber}`, Translation>> & {
  title?: Translation;
  products?: unknown;
};

export function readComparison(settings: ComparisonSettings | undefined, lang: Language) {
  const title = translated(settings?.title, lang) || (lang === 'ar' ? 'مقارنة المنتجات' : 'Product comparison');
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
  return { title, columns, attributes };
}
