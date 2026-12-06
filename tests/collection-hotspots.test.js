import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';
import { restoreEditorFields } from '../preview/editor-fields.js';
import { installTemplateSaveCompatibility } from '../preview/template-save.js';

let definition, readCollectionPoints, readCollectionAction, loadHotspotProduct, server;

before(async () => {
  const manifest = JSON.parse(await readFile(new URL('../twilight-bundle.json', import.meta.url)));
  definition = manifest.components.find(component => component.name === 'rihanna-collection-hotspots');
  server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, hmr: false, watch: null } });
  ({ readCollectionPoints, readCollectionAction } = await server.ssrLoadModule('/src/components/rihanna-collection-hotspots/settings.ts'));
  ({ loadHotspotProduct } = await server.ssrLoadModule('/src/components/rihanna-collection-hotspots/product.ts'));
});
after(() => server?.close());

test('the editor exposes the collection under its approved name with up to six positioned points', () => {
  assert.equal(definition.title, 'اكتشف المجموعة');
  const field = id => definition.fields.find(item => item.id === id);
  assert.equal(field('title').value.ar, definition.title);
  assert.match(field('title').value.en, /collection/i);
  const points = field('points');
  assert.equal(points.maxLength, 6);
  const child = key => points.fields.find(item => item.id === 'points.' + key);
  for (const key of ['x', 'y']) {
    assert.equal(child(key).type, 'number');
    assert.equal(child(key).minimum, 0);
    assert.equal(child(key).maximum, 100);
  }
  const product = child('product');
  assert.equal(product.source, 'products');
  assert.equal(product.required, false);
  const [firstSlot, ...emptySlots] = points.value;
  const selection = { ...firstSlot, 'points.product': [{ value: 52, label: 'Serum' }] };
  assert.deepEqual(readCollectionPoints([selection, ...emptySlots], 'en'), [
    { productId: 52, title: 'Serum', x: firstSlot['points.x'], y: firstSlot['points.y'] },
  ]);
  assert.ok(!product.multichoice);
  assert.ok(!child('price') && !child('description'));
  assert.equal(field('action_url').format, 'variable-list');
  assert.ok(field('action_label').multilanguage);
});

test('native selections and legacy rows keep their physical position in both languages', () => {
  const rows = [
    { product: '21', x: 0, y: '100' },
    { 'points.product': [{ value: 32, label: 'Serum' }], 'points.x': '63', 'points.y': '0' },
    { points: [{ product: { id: 43, name: 'Roller' }, x: 100, y: 25 }] },
    { 'points.title': { ar: 'قديم', en: 'Legacy' }, 'points.description': 'Previous description', x: 15, y: 62 },
    { 'points.product': [], 'points.title': 'Cleared selection', x: 18, y: 19 },
    { product: null, title: 'Cleared selection', points: { product: 99, title: 'Nested', x: 1, y: 2 } },
  ];
  for (const lang of ['ar', 'en']) {
    const points = readCollectionPoints({ points: rows }, lang);
    assert.deepEqual(points.map(({ productId, x, y }) => [productId, x, y]), [
      [21, 0, 100], [32, 63, 0], [43, 100, 25], [undefined, 15, 62],
    ]);
    assert.equal(points[3].title, lang === 'ar' ? 'قديم' : 'Legacy');
  }
});

test('only usable points count toward the six-point limit and retain the merchant order', () => {
  for (const value of [null, 42, 'invalid', {}, { points: 'invalid' }]) {
    assert.deepEqual(readCollectionPoints(value, 'en'), []);
  }
  const rows = [null, {}, { product: [] }, { product: -1 }, { product: 'abc' },
    ...Array.from({ length: 7 }, (_, i) => ({ product: i + 1, x: i, y: 100 - i }))];
  assert.deepEqual(readCollectionPoints(rows, 'en').map(point => point.productId), [1, 2, 3, 4, 5, 6]);
});

test('coordinates stay on the image and invalid input falls back to its center', () => {
  for (const [x, y, expected] of [
    [-20, '130', [0, 100]], [' 30 ', '75', [30, 75]],
    [null, '', [50, 50]], [' ', 'abc', [50, 50]], [Infinity, NaN, [50, 50]],
  ]) {
    const [point] = readCollectionPoints([{ product: 21, x, y }], 'en');
    assert.deepEqual([point.x, point.y], expected);
  }
});

test('editing, saving and reopening a template preserves the selected product, group link and coordinates', async () => {
  const { name, fields } = definition;
  const points = [{ 'points.product': [{ value: 52, label: 'Chair' }], 'points.x': 0, 'points.y': 100 }];
  const image = { url: '/chair.webp', alt: { ar: 'المجموعة', en: 'Collection' } };
  const submitted = { image, points, action_url: '/set/p100' };
  const dataKey = 'form-builder::data_' + name;
  const cache = new Map([[dataKey, JSON.stringify(submitted)]]);
  const storage = { getItem: key => cache.get(key), setItem: (key, value) => cache.set(key, value) };
  const editor = { localStorage: storage, fetch: async (_, init) => JSON.parse(init.body) };
  installTemplateSaveCompatibility(editor);
  const edited = fields.map(field => Object.hasOwn(submitted, field.id)
    ? { ...field, value: submitted[field.id] } : field);
  const saved = await editor.fetch('/__salla_demo/templates', { method: 'POST',
    body: JSON.stringify({ components: [{ name, fields: edited }] }) });
  const snapshot = saved.components[0].fields;
  storage.setItem('form-builder::' + name, JSON.stringify(snapshot));
  storage.setItem(dataKey, JSON.stringify(Object.fromEntries(snapshot.map(field => [field.id, field.value]))));
  restoreEditorFields(name, fields, storage);
  const reopened = JSON.parse(storage.getItem(dataKey));
  assert.deepEqual(reopened.image, image);
  assert.deepEqual(reopened.points, points);
  assert.equal(reopened.action_url, '/set/p100');
  const [point] = readCollectionPoints(reopened.points, 'ar');
  assert.deepEqual([point.productId, point.x, point.y], [52, 0, 100]);
});

function installStorefront(t, getDetails, money) {
  const previous = globalThis.window;
  globalThis.window = { salla: { product: { getDetails }, money } };
  t.after(() => {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  });
}

test('the separate collection link resolves product selections, saved routes and custom destinations', t => {
  installStorefront(t, async () => undefined);
  const base = 'https://shop.example/';
  const read = (action_url, action_url__type) =>
    readCollectionAction({ action_label: { en: 'Shop the set', ar: 'شراء المجموعة' }, action_url, action_url__type }, 'en', base);
  for (const selection of [47, [{ value: 47, label: 'Full set' }]]) {
    const action = read(selection, [{ value: 'products' }]);
    assert.deepEqual(action, { label: 'Shop the set', href: base + 'redirect/products/47' });
  }
  assert.equal(read('redirect/products/47').href, base + 'redirect/products/47');
  assert.equal(read('/my-set', 'custom').href, base + 'my-set');
  for (const invalid of [[], null, 'javascript:void(0)']) assert.equal(read(invalid, 'custom'), undefined);
});

test('the card uses the selected catalogue product, current price and canonical storefront link', async t => {
  const base = 'https://shop.example/';
  const info = { id: 52, name: ' Rose serum ', url: '/rose/p52', currency: 'SAR', price: 90 };
  let data = info;
  installStorefront(t, async id => {
    assert.equal(id, 52);
    return { data: { data } };
  }, ({ amount, currency }) => amount + ' ' + currency);
  const load = () => loadHotspotProduct(52, 'en', base);
  assert.deepEqual(await load(), { name: 'Rose serum', price: '90 SAR', url: base + 'rose/p52' });
  data = { ...info, is_on_sale: true, sale_price: 65 };
  assert.equal((await load()).price, '65 SAR');
  data = { ...info, price: 0 };
  assert.equal((await load()).price, '0 SAR');
  data = { ...info, price: null };
  assert.equal((await load()).price, '');
  data = { ...info, starting_price: 45 };
  assert.equal((await load()).price, 'From 45 SAR');
});

test('hidden or mismatched products, unusable destinations and failed lookups supply no purchase data', async t => {
  const info = { id: 52, name: 'Rose serum', url: '/rose/p52', price: 90, currency: 'SAR' };
  let data;
  installStorefront(t, async () => {
    if (!data) throw new Error('Product unavailable');
    return { data };
  });
  for (const invalid of [{ id: 12 }, { status: 'hidden' }, { url: '#' }, { url: 'javascript:void(0)' }, { name: '' }]) {
    data = { ...info, ...invalid };
    assert.equal(await loadHotspotProduct(52, 'ar', 'https://shop.example/'), undefined);
  }
  data = undefined;
  assert.equal(await loadHotspotProduct(52, 'ar', 'https://shop.example/'), undefined);
});
