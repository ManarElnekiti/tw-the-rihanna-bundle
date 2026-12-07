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

test('native product selections keep their order and localized attributes, capped at four distinct IDs', () => {
  const settings = { attribute_1: { ar: 'الحجم', en: 'Size' }, attribute_2: 'Empty row', products: { products: [
    { 'products.product': [], product: 99 },
    { 'products.product': [{ value: '12' }], 'products.value_1': { ar: 'صغير', en: 'Small' } },
    { products: [{ product: { id: 21 }, value_1: '30 ml' }] },
    { product: 12, value_1: 'Duplicate' }, { product: -3 }, { product: '3.5' },
    { product: 14, value_3: 'Unlabeled' }, { product: 15 }, { product: 16 },
  ] } };
  for (const [lang, label, first] of [['en', 'Size', 'Small'], ['ar', 'الحجم', 'صغير']]) {
    const comparison = readComparison(settings, lang);
    assert.deepEqual(comparison.columns.map(column => column.id), [12, 21, 14, 15]);
    assert.deepEqual(comparison.attributes, [{ index: 0, label }]);
    assert.deepEqual(comparison.columns.map(column => column.values[0]), [first, '30 ml', '', '']);
  }
});

test('the editor saves and reopens reordered product pickers with their own comparison values', async () => {
  const field = id => definition.fields.find(input => input.id === id);
  const list = field('products');
  assert.equal(list.type, 'collection');
  assert.equal(list.minLength, 2);
  assert.equal(list.maxLength, 4);
  assert.equal(list.fields.find(input => input.id === 'products.product').source, 'products');
  assert.equal(readComparison({ products: list.value }, 'en').columns.length, 0);
  const products = [32, 11].map(id => ({
    'products.product': [{ value: id, label: 'Product ' + id }],
    'products.value_1': { ar: 'الحجم ' + id, en: 'Size ' + id },
  }));
  const data = { products, attribute_1: { ar: 'الحجم', en: 'Size' } };
  const key = 'form-builder::data_' + name;
  const cache = new Map([[key, JSON.stringify(data)]]);
  const storage = { getItem: k => cache.get(k), setItem: (k, v) => cache.set(k, v) };
  const fields = definition.fields.map(input => ({ ...input, value: data[input.id] ?? input.value }));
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
    assert.deepEqual(values.products, products);
    assert.deepEqual(readComparison(values, 'en').columns.map(c => [c.id, c.values[0]]),
      [[32, 'Size 32'], [11, 'Size 11']]);
  }
});
