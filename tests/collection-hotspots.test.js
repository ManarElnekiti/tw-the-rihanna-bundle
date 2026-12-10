import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';
import { restoreEditorFields } from '../preview/editor-fields.js';
import { installTemplateSaveCompatibility } from '../preview/template-save.js';

let definition, readCollectionPoints, readCollectionGroup, loadCatalogProduct, splitRiyalPrice, server;

before(async () => {
  const manifest = JSON.parse(await readFile(new URL('../twilight-bundle.json', import.meta.url)));
  definition = manifest.components.find(component => component.name === 'rihanna-collection-hotspots');
  server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, hmr: false, watch: null } });
  ({ readCollectionPoints, readCollectionGroup } = await server.ssrLoadModule('/src/components/rihanna-collection-hotspots/settings.ts'));
  ({ loadCatalogProduct, splitRiyalPrice } = await server.ssrLoadModule('/src/shared/catalog-product.ts'));
});
after(() => server?.close());

test('the editor exposes the collection under its approved name with up to six positioned points', () => {
  assert.equal(definition.title, 'اكتشف المجموعة');
  const field = id => definition.fields.find(item => item.id === id);
  assert.equal(definition.icon, 'sicon-format-fill');
  assert.match(field('section_settings').value, /selected-icon sicon-format-fill/);
  assert.equal(field('title'), undefined);
  assert.equal(field('description'), undefined);
  assert.equal(field('section_icon_color'), undefined);
  assert.equal(field('image').format, 'image');
  assert.equal(field('image').required, true);
  assert.equal(field('image').value, null);
  assert.equal(field('action_url').description, undefined);
  const points = field('points');
  assert.equal(points.maxLength, 6);
  const child = key => points.fields.find(item => item.id === 'points.' + key);
  for (const key of ['x', 'y']) {
    assert.equal(child(key).type, 'number');
    assert.equal(child(key).minimum, 0);
    assert.equal(child(key).maximum, 100);
  }
  const product = child('product');
  assert.equal(product.label, 'اختر منتج');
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
  assert.equal(field('action_url').source, 'products');
  assert.deepEqual(field('action_url').sources.map(option => option.value), ['products', 'custom']);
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

  // Previously configured templates retain their link source and gain the new product label.
  const oldUrl = { ...fields.find(field => field.id === 'action_url'), label: 'رابط شراء المجموعة', source: 'custom', selected: '', value: '' };
  storage.setItem('form-builder::' + name, JSON.stringify([oldUrl, { id: 'title', value: 'Old section title' }]));
  storage.setItem(dataKey, JSON.stringify({ action_url: '', title: 'Old section title' }));
  restoreEditorFields(name, fields, storage);
  const migrated = JSON.parse(storage.getItem('form-builder::' + name));
  const chooser = migrated.find(field => field.id === 'action_url');
  assert.equal(chooser.label, 'منتج المجموعة');
  assert.equal(chooser.source, 'custom');
  assert.ok(chooser.sources.some(option => option.value === 'products'));
  assert.ok(!migrated.some(field => field.id === 'title'));
});

function installStorefront(t, getDetails, money) {
  const previous = globalThis.window;
  globalThis.window = { salla: { product: { getDetails }, money } };
  t.after(() => {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  });
}

test('the collection uses the chosen catalogue item or a saved store product URL for its details', t => {
  installStorefront(t, async () => undefined);
  const base = 'https://shop.example/';
  const read = (action_url, action_url__type, label = 'Shop the set') =>
    readCollectionGroup({ action_label: { en: label }, action_url, action_url__type }, 'en', base);
  for (const selection of [47, [{ value: 47, label: 'Full set' }]]) {
    const action = read(selection, [{ value: 'products' }]);
    assert.equal(action.label, 'Shop the set');
    assert.equal(action.href, base + 'redirect/products/47');
    assert.equal(action.productId, 47);
  }
  assert.equal(read([{ value: 47, label: 'Full set' }]).title, 'Full set');
  assert.equal(read('redirect/products/47').productId, 47);
  assert.equal(read(47, 'products', '').productId, 47);
  assert.equal(read('/my-set/p47?offer=true', 'custom').productId, 47);
  assert.deepEqual(read('/my-set', 'custom'), { href: base + 'my-set', label: 'Shop the set', productId: undefined, title: '' });
  assert.equal(read('/my-set', 'custom', ''), undefined);
  assert.equal(read('https://another-shop.example/redirect/products/47', 'custom').productId, undefined);
  for (const invalid of [[], null, 'javascript:void(0)']) assert.equal(read(invalid, 'custom'), undefined);
  // In the bundle editor the iframe and store have different origins.
  globalThis.window.Salla = { url: { get: path => 'https://salla.sa/demo/' + path } };
  assert.equal(read('https://salla.sa/demo/redirect/products/47').productId, 47);
  assert.equal(read('https://salla.sa/another-shop/product/p47', 'custom').productId, undefined);
});

test('the card uses the selected catalogue product, current price and canonical storefront link', async t => {
  const base = 'https://shop.example/';
  const info = { id: 52, name: ' Rose serum ', url: '/rose/p52', currency: 'SAR', price: 90 };
  let data = info;
  installStorefront(t, async id => {
    assert.equal(id, 52);
    return { data: { data } };
  }, ({ amount, currency }) => amount + ' ' + currency);
  const load = () => loadCatalogProduct(52, 'en', base);
  assert.deepEqual(await load(), { name: 'Rose serum', price: '90 SAR', url: base + 'rose/p52' });
  data = { ...info, image: { url: '/rose.jpg' }, thumbnail: '/thumbnail.webp' };
  assert.equal((await load()).image, base + 'rose.jpg');
  data.image = { url: '#placeholder' };
  assert.equal((await load()).image, base + 'thumbnail.webp');
  data.thumbnail = 'data:image/png;base64,invalid';
  assert.equal((await load()).image, undefined);
  data = { ...info, is_on_sale: true, sale_price: 65 };
  assert.equal((await load()).price, '65 SAR');
  data = { ...info, price: 0 };
  assert.equal((await load()).price, '0 SAR');
  data = { ...info, price: null };
  assert.equal((await load()).price, '');
  data = { ...info, starting_price: 45 };
  assert.equal((await load()).price, 'From 45 SAR');
});

test('the collection riyal symbol preserves SDK digits and appears only on Saudi riyal prices', async t => {
  for (const price of ['93.5 SAR', 'SAR 93.5', '⃁93.5']) {
    assert.deepEqual(splitRiyalPrice(price), { prefix: '', number: '93.5' });
  }
  assert.deepEqual(splitRiyalPrice('ابتداءً من ‏٩٣٫٥ ر.س.‏'), { prefix: 'ابتداءً من ', number: '٩٣٫٥' });
  for (const price of ['$93.5', '93.5 QAR', '٩٣ د.إ.', '–', '1SAR5', '93.5']) {
    assert.equal(splitRiyalPrice(price), undefined);
  }
  installStorefront(t, async () => ({ id: 52, name: 'Set', url: '/collection/p52', price: 93.5 }),
    () => '93.5&nbsp;<i class="sicon-sar"></i>');
  const product = await loadCatalogProduct(52, 'ar', 'https://shop.example/');
  assert.deepEqual(splitRiyalPrice(product.price), { prefix: '', number: '93.5' });
  assert.ok(!product.price.includes('<'));
});

test('collection pricing and review counts follow the catalogue, including variants and hidden zero prices', async t => {
  const base = 'https://shop.example/';
  const sale = {
    id: 52, name: 'Full set', url: '/set/p52', currency: 'SAR', price: 93.5, sale_price: 93.5,
    is_on_sale: true, regular_price: 110, rating: { stars: 4.5, count: '2' },
  };
  let data = sale;
  installStorefront(t, async () => ({ data }), ({ amount, currency }) => amount + ' ' + currency);
  const load = () => loadCatalogProduct(52, 'en', base);
  assert.deepEqual(await load(), {
    name: 'Full set', url: base + 'set/p52', price: '93.5 SAR', regularPrice: '110 SAR',
    discountPercent: 15, rating: { value: 4.5, count: 2 },
  });
  data = { ...sale, sale_price: 99.9, regular_price: 100 };
  assert.ok(Math.abs((await load()).discountPercent - 0.1) < 1e-9);
  for (const patch of [{ is_on_sale: false }, { regular_price: 93.5 }, { regular_price: null }]) {
    data = { ...sale, ...patch, rating: { stars: 0, count: 0 } };
    const group = await load();
    assert.equal(group.price, '93.5 SAR');
    assert.equal(group.regularPrice, undefined);
    assert.equal(group.discountPercent, undefined);
    assert.equal(group.rating, undefined);
  }
  data = { ...sale, starting_price: 50 };
  const variant = await load();
  assert.equal(variant.price, 'From 50 SAR');
  assert.equal(variant.regularPrice, undefined);
  assert.equal(variant.discountPercent, undefined);
  globalThis.window.salla.config = { get: key => key === 'store.settings.product.show_price_as_dash' };
  data = { ...sale, price: 0, sale_price: 0 };
  const hidden = await load();
  assert.equal(hidden.price, '–');
  assert.equal(hidden.regularPrice, undefined);
  assert.equal(hidden.discountPercent, undefined);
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
    assert.equal(await loadCatalogProduct(52, 'ar', 'https://shop.example/'), undefined);
  }
  data = undefined;
  assert.equal(await loadCatalogProduct(52, 'ar', 'https://shop.example/'), undefined);
});

function photoElement(values = {}) {
  return { offsetWidth: 44, style: {
    getPropertyValue: key => values[key] || '', setProperty: (key, value) => { values[key] = value; },
  } };
}

function imageStage(image, bounds) {
  return { ...photoElement(), querySelector: () => image, getBoundingClientRect: () => bounds,
    ownerDocument: { defaultView: { getComputedStyle: element => element.style } } };
}

test('rectangular photos keep dots aligned through a crop, image replacement and resize', async () => {
  const { positionImagePoints } = await server.ssrLoadModule('/src/components/rihanna-collection-hotspots/image.ts');
  const image = { naturalWidth: 1200, naturalHeight: 400 };
  const bounds = { width: 400, height: 200 };
  const dots = [photoElement({ '--x': '20%', '--y': '25%' })];
  const stage = imageStage(image, bounds);
  const projection = () => {
    positionImagePoints(stage, dots);
    return [stage.style.getPropertyValue('--hotspot-fit'), ...dots.map(({ style }) =>
      ['--display-x', '--display-y'].map(key => Math.round(parseFloat(style.getPropertyValue(key)) * 100) / 100))];
  };
  assert.deepEqual(projection(), ['cover', [5, 25]]);
  dots.push(photoElement({ '--x': '0%', '--y': '100%' }));
  assert.deepEqual(projection(), ['contain', [20, 33.33], [0, 83.33]]);
  image.naturalWidth = 0;
  assert.deepEqual(projection(), ['cover', [20, 25], [0, 100]]);
  image.naturalWidth = 200;
  assert.deepEqual(projection(), ['contain', [42.5, 25], [37.5, 100]]);
  bounds.width = 100;
  assert.deepEqual(projection(), ['cover', [20, 25], [0, 100]]);
  assert.equal(dots[0].style.getPropertyValue('--x'), '20%');
});

test('the tall desktop frame shifts a cover crop just enough for its outer product, or fits the whole photo', async () => {
  const { positionImagePoints } = await server.ssrLoadModule('/src/components/rihanna-collection-hotspots/image.ts');
  const image = { naturalWidth: 1600, naturalHeight: 900 };
  const bounds = { width: 800, height: 600 };
  const dots = [10, 53, 75, 80].map(x => photoElement({ '--x': x + '%', '--y': '50%' }));
  const stage = imageStage(image, bounds);
  const percent = (element, key) => parseFloat(element.style.getPropertyValue(key));
  stage.style.setProperty('--hotspot-reframe', '1');
  positionImagePoints(stage, dots);
  assert.equal(stage.style.getPropertyValue('--hotspot-fit'), 'cover');
  // 800px of a 1066.67px-wide bitmap are visible. Leave half of the 44px hit target on either side.
  assert.ok(Math.abs(percent(stage, '--hotspot-position-x') - 31.75) < .01);
  assert.equal(percent(stage, '--hotspot-position-y'), 50);
  assert.ok(Math.abs(percent(dots[0], '--display-x') * 8 - 22) < .01);
  assert.ok(Math.abs(percent(dots[3], '--display-x') * 8 - 768.67) < .01);

  // The same product coordinates on mobile use its original centered whole-photo fallback.
  stage.style.setProperty('--hotspot-reframe', '');
  positionImagePoints(stage, dots);
  assert.equal(stage.style.getPropertyValue('--hotspot-fit'), 'contain');
  assert.equal(percent(stage, '--hotspot-position-x'), 50);

  stage.style.setProperty('--hotspot-reframe', '1');
  dots[3].style.setProperty('--x', '90%');
  positionImagePoints(stage, dots);
  assert.equal(stage.style.getPropertyValue('--hotspot-fit'), 'contain');
  assert.equal(percent(dots[3], '--display-x'), 90);

  // Portrait uploads can need a vertical reframe instead.
  Object.assign(image, { naturalWidth: 900, naturalHeight: 1600 });
  Object.assign(bounds, { width: 600, height: 800 });
  dots[0].style.setProperty('--y', '90%');
  positionImagePoints(stage, dots);
  assert.equal(stage.style.getPropertyValue('--hotspot-fit'), 'cover');
  assert.equal(percent(stage, '--hotspot-position-x'), 50);
  assert.ok(Math.abs(percent(stage, '--hotspot-position-y') - 68.25) < .01);
  assert.ok(Math.abs(percent(dots[0], '--display-y') * 8 - 778) < .01);
});
