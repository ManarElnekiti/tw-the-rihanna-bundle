import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';
import { restoreEditorFields } from '../preview/editor-fields.js';
import { installTemplateSaveCompatibility } from '../preview/template-save.js';

const name = 'rihanna-product-comparison';
let definition, readComparison, server;
before(async () => {
  const manifest = JSON.parse(await readFile(new URL('../twilight-bundle.json', import.meta.url)));
  definition = manifest.components.find(component => component.name === name);
  server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, watch: null } });
  ({ readComparison } = await server.ssrLoadModule('/src/components/rihanna-product-comparison/settings.ts'));
});
after(() => server?.close());

test('layouts use the approved names, preserve classic saved comparisons, and highlight only a compared product', () => {
  const layout = definition.fields.find(field => field.id === 'layout');
  const picker = definition.fields.find(field => field.id === 'featured_product');
  assert.deepEqual(layout.options.map(option => [option.value, option.label]), [
    ['classic', 'جدول بسيط'], ['editorial', 'جدول مميز'], ['cards', 'بطاقات'],
  ]);
  assert.equal(layout.value, 'classic');
  assert.deepEqual(layout.selected, [layout.options[0]]);
  assert.equal(picker.source, 'products');
  assert.equal(picker.required, false);
  assert.deepEqual(picker.value, []);

  const config = { products: [{ product: 21 }, { product: 12 }], featured_product: [{ value: '12' }] };
  for (const value of [undefined, [], 'retired-layout', { value: 'classic' }]) {
    const result = readComparison({ ...config, layout: value }, 'ar');
    assert.equal(result.layout, 'classic');
    assert.equal(result.featuredProductId, undefined);
  }
  const editorial = readComparison({ ...config, layout: [{ value: 'editorial' }] }, 'en');
  assert.equal(editorial.layout, 'editorial');
  assert.equal(editorial.featuredProductId, undefined);
  const cards = readComparison({ ...config, layout: 'cards', products: [...config.products].reverse() }, 'ar');
  assert.equal(cards.layout, 'cards');
  assert.equal(cards.featuredProductId, 12);
  for (const selection of [undefined, [], { id: 45 }]) {
    assert.equal(readComparison({ ...config, layout: 'cards', featured_product: selection }, 'en').featuredProductId, undefined);
  }
});

test('native product selections keep their order and localized attributes, capped at four distinct IDs', () => {
  const settings = { attribute_count: '3', attribute_1: { ar: 'الحجم', en: 'Size' }, attribute_2: 'Empty row', products: { products: [
    { 'products.product': [], product: 99 },
    { 'products.product': [{ value: '12' }], 'products.value_1': { ar: 'صغير', en: 'Small' } },
    { products: [{ product: { id: 21 }, value_1: '30 ml' }] },
    { product: 12, value_1: 'Duplicate' }, { product: -3 }, { product: '3.5' },
    { product: 14, value_3: 'Unlabeled' }, { product: 15 }, { product: 16 },
  ] } };
  for (const [lang, label, first] of [['en', 'Size', 'Small'], ['ar', 'الحجم', 'صغير']]) {
    const comparison = readComparison(settings, lang);
    assert.deepEqual(comparison.columns.map(column => column.id), [12, 21, 14, 15]);
    assert.deepEqual(comparison.attributes, [{ index: 0, label }, { index: 2, label: '' }]);
    assert.deepEqual(comparison.columns.map(column => column.values[0]), [first, '30 ml', '', '']);
  }
});

test('section and row titles can be cleared independently in each language', () => {
  for (const lang of ['ar', 'en']) {
    assert.equal(readComparison(undefined, lang).title, '');
    assert.equal(readComparison({ products: [{ product: 15 }, { product: 18 }] }, lang).title, '');
  }
  assert.equal(readComparison(undefined, 'en').centerTitle, false);
  for (const title of [null, '', '   ', {}]) {
    assert.equal(readComparison({ title }, 'en').title, '');
  }
  const config = {
    title: { ar: ' ', en: 'Compare' }, center_title: 'true',
    attribute_count: '1', attribute_1: { ar: '', en: 'Size' }, products: [{ product: 12, value_1: '250 ml' }, { product: 21 }],
  };
  const arabic = readComparison(config, 'ar');
  assert.equal(arabic.title, '');
  assert.equal(arabic.centerTitle, true);
  assert.deepEqual(arabic.attributes, [{ index: 0, label: '' }]);
  const english = readComparison({ ...config, center_title: 'false' }, 'en');
  assert.equal(english.title, 'Compare');
  assert.equal(english.centerTitle, false);
  assert.deepEqual(english.attributes, [{ index: 0, label: 'Size' }]);
  assert.equal(readComparison({ title: { en: 'Compare' } }, 'ar').title, '');
});

test('the selected count limits numbered rows and keeps populated values with or without labels', () => {
  const values = Object.fromEntries(Array.from({ length: 10 }, (_, i) => ['value_' + (i + 1), 'Value ' + (i + 1)]));
  const config = { products: [{ product: 10, ...values }, { product: 11 }] };
  for (let n = 0; n <= 10; ++n) {
    for (const selection of [n, String(n), { value: String(n) }, [{ value: String(n) }]]) {
      const result = readComparison({ ...config, attribute_count: selection }, 'en');
      assert.deepEqual(result.attributes.map(row => row.index), Array.from({ length: n }, (_, i) => i));
      assert.equal(result.columns.length, 2);
    }
  }
  for (const value of [undefined, null, '', [], 'invalid', '1.5', -1, 11]) {
    assert.equal(readComparison({ ...config, attribute_count: value }, 'en').attributes.length, 0);
  }
});

test('the editor saves and reopens reordered product pickers with their own comparison values', async () => {
  const field = id => definition.fields.find(input => input.id === id);
  const list = field('products');
  assert.equal(list.type, 'collection');
  assert.equal(list.minLength, 2);
  assert.equal(list.maxLength, 4);
  assert.equal(field('attribute_fields'), undefined);
  assert.equal(definition.fields[definition.fields.indexOf(field('title')) + 1].id, 'center_title');
  assert.equal(field('center_title').value, false);
  const count = field('attribute_count');
  assert.equal(count.label, 'عدد عناصر المقارنة');
  assert.equal(count.format, 'dropdown-list');
  assert.equal(count.value, '0');
  assert.deepEqual(count.options.map(option => option.value), Array.from({ length: 11 }, (_, i) => String(i)));
  assert.deepEqual(count.selected, [count.options[0]]);
  const ordinals = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
  for (const [index, ordinal] of ordinals.entries()) {
    const n = index + 1;
    const label = field('attribute_' + n);
    const value = list.fields.find(input => input.id === 'products.value_' + n);
    assert.equal(label.label, `العنصر ${ordinal} — اختياري`);
    assert.equal(value.label, `قيمة العنصر ${ordinal}`);
    assert.equal(label.multilanguage, true);
    assert.equal(label.required, false);
    assert.equal(value.multilanguage, true);
    assert.ok(label.class);
    assert.equal(value.class, label.class);
  }
  assert.equal(list.fields.find(input => input.id === 'products.product').source, 'products');
  assert.equal(readComparison({ products: list.value }, 'en').columns.length, 0);
  const products = [32, 11].map(id => ({
    'products.product': [{ value: id, label: 'Product ' + id }],
    'products.value_1': { ar: 'الحجم ' + id, en: 'Size ' + id },
    'products.value_5': { ar: 'الوزن ' + id, en: 'Weight ' + id },
    'products.value_10': { ar: 'المادة ' + id, en: 'Material ' + id },
  }));
  const data = { products, attribute_count: [count.options[10]], layout: [field('layout').options[2]], featured_product: products[1]['products.product'],
    attribute_1: { ar: 'الحجم', en: 'Size' },
    attribute_5: { ar: 'الوزن', en: 'Weight' }, attribute_10: { ar: 'المادة', en: 'Material' } };
  const key = 'form-builder::data_' + name;
  const cache = new Map([[key, JSON.stringify(data)]]);
  const storage = { getItem: k => cache.get(k), setItem: (k, v) => cache.set(k, v) };
  const fields = definition.fields.map(input => ({ ...input, value: data[input.id] ?? input.value }));
  // The drawer can hold the current selection while the named-template value is still empty.
  const featured = fields.find(input => input.id === 'featured_product');
  featured.selected = data.featured_product;
  featured.value = [];
  const editor = { localStorage: storage, fetch: async (_, init) => JSON.parse(init.body) };
  await installTemplateSaveCompatibility(editor);
  const saved = await editor.fetch('/__salla_demo/templates', { method: 'POST',
    body: JSON.stringify({ components: [{ name, fields }] }) });
  const savedFields = saved.components[0].fields;
  storage.setItem('form-builder::' + name, JSON.stringify(savedFields));
  restoreEditorFields(name, definition.fields, storage);
  const reopened = JSON.parse(storage.getItem('form-builder::' + name));
  for (const inputs of [savedFields, reopened]) {
    const values = Object.fromEntries(inputs.map(input => [input.id, input.value]));
    assert.deepEqual(inputs.find(input => input.id === 'featured_product').selected, data.featured_product);
    assert.deepEqual(values.products, products);
    for (const lang of ['ar', 'en']) {
      const comparison = readComparison(values, lang);
      assert.equal(comparison.layout, 'cards');
      assert.equal(comparison.featuredProductId, 11);
      assert.deepEqual(comparison.attributes, [
        { index: 0, label: data.attribute_1[lang] },
        { index: 4, label: data.attribute_5[lang] },
        { index: 9, label: data.attribute_10[lang] },
      ]);
      assert.deepEqual(comparison.columns.map(c => [c.id, c.values[0], c.values[4], c.values[9]]),
        products.map(p => [p['products.product'][0].value, p['products.value_1'][lang],
          p['products.value_5'][lang], p['products.value_10'][lang]]));
    }
  }
  storage.setItem(key, JSON.stringify({ ...data, attribute_count: [count.options[0]], featured_product: [] }));
  const cleared = await editor.fetch('/__salla_demo/templates', { method: 'POST',
    body: JSON.stringify({ components: [{ name, fields: savedFields }] }) });
  const clearedPicker = cleared.components[0].fields.find(input => input.id === 'featured_product');
  assert.deepEqual(clearedPicker.value, []);
  assert.deepEqual(clearedPicker.selected, []);
  const reducedFields = cleared.components[0].fields;
  assert.equal(reducedFields.find(input => input.id === 'attribute_count').value, '0');
  storage.setItem('form-builder::' + name, JSON.stringify(reducedFields));
  restoreEditorFields(name, definition.fields, storage);
  const reduced = Object.fromEntries(JSON.parse(storage.getItem('form-builder::' + name)).map(input => [input.id, input.value]));
  assert.deepEqual(readComparison(reduced, 'ar').attributes, []);
  assert.deepEqual(reduced.products, products);
  assert.equal(readComparison({ ...reduced, attribute_count: '10' }, 'ar').attributes.at(-1).label, data.attribute_10.ar);
});
