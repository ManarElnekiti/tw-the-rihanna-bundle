import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';
import { restoreEditorFields } from '../preview/editor-fields.js';
import { installTemplateSaveCompatibility } from '../preview/template-save.js';

const base = 'https://merchant.example/';
let definition, readStoreBenefits, server;
before(async () => {
  const manifest = JSON.parse(await readFile(new URL('../twilight-bundle.json', import.meta.url)));
  definition = manifest.components.find(item => item.name === 'rihanna-benefits');
  server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, hmr: false, watch: null } });
  ({ readStoreBenefits } = await server.ssrLoadModule('/src/components/rihanna-benefits/settings.ts'));
});
after(() => server?.close());

test('four bilingual benefits are editable across four layouts in each new section', () => {
  const fields = Object.fromEntries(definition.fields.map(field => [field.id, field]));
  assert.equal(definition.title, 'مزايـــا المتجر');
  assert.equal(fields.benefits.minLength, 3);
  assert.equal(fields.benefits.maxLength, 6);
  assert.deepEqual(fields.preset.options.map(option => option.value), ['row', 'image', 'editorial', 'grid']);
  assert.equal(fields.center_header.value, false);
  assert.equal(Object.hasOwn(fields, 'glass_cards'), false);
  const defaults = Object.fromEntries(definition.fields.map(field => [field.id, field.value]));
  for (const lang of ['ar', 'en']) {
    const { title, layout, benefits } = readStoreBenefits(defaults, lang, base);
    assert.equal(layout, 'row');
    assert.equal(title, fields.title.value[lang]);
    assert.equal(benefits.length, 4);
    for (const item of benefits) {
      assert.match(item.title, lang === 'ar' ? /\p{Script=Arabic}/u : /[a-z]/i);
      assert.equal(item.href, '');
    }
  }
});

test('only titled items count toward the six benefits and retain their merchant order', () => {
  const rows = [null, { description: 'Orphan' }, { title: { ar: '   ' }, image: '/orphan.png' },
    { title: { en: 'Choose' }, icon: 'sicon-chat' },
    { 'benefits.title': { ar: 'توصيل', en: 'Delivery' }, 'benefits.icon': 'invalid class' },
    { benefits: [{ title: 'Contact', description: { en: 'Call us' } }] },
    { title: 'Fourth' }, { title: 'Fifth' }, { title: 'Sixth' }, { title: 'Seventh' }];
  const { benefits } = readStoreBenefits({ benefits: { benefits: rows } }, 'ar', base);
  assert.deepEqual(benefits.map(item => item.title), ['Choose', 'توصيل', 'Contact', 'Fourth', 'Fifth', 'Sixth']);
  assert.equal(benefits[0].icon, 'sicon-chat');
  assert.equal(benefits[1].icon, 'sicon-check');
  assert.equal(benefits[2].description, 'Call us');
  assert.deepEqual(readStoreBenefits({ benefits: rows.slice(0, 3) }, 'en', base).benefits, []);
});

test('only the image layout uses the main upload and a failed thumbnail retains its icon', () => {
  const image = [{ url: '/shop.webp', alt: { ar: 'المتجر', en: 'Shop' } }];
  const benefits = [{ title: 'Support', image: { original: '/contact.webp' }, icon: 'sicon-chat' }];
  const data = { image, benefits, preset: [{ value: 'image' }] };
  const section = readStoreBenefits(data, 'ar', base);
  assert.equal(section.layout, 'image');
  assert.deepEqual(section.image, { src: base + 'shop.webp', alt: 'المتجر' });
  assert.equal(section.benefits[0].image.src, base + 'contact.webp');
  for (const preset of ['row', 'editorial', 'grid', 'unknown']) {
    const result = readStoreBenefits({ ...data, preset }, 'en', base);
    assert.equal(result.layout, preset === 'unknown' ? 'row' : preset);
    assert.equal(result.image, undefined);
  }
  assert.equal(readStoreBenefits({ ...data, image: null }, 'en', base).layout, 'grid');
  const failed = readStoreBenefits(data, 'en', base, new Set([section.image.src, section.benefits[0].image.src]));
  assert.equal(failed.layout, 'grid');
  assert.equal(failed.image, undefined);
  assert.equal(failed.benefits[0].image, undefined);
  assert.equal(failed.benefits[0].icon, 'sicon-chat');
});

test('resolved native links work and a cleared scoped destination overrides stale row data', () => {
  const rows = [
    { title: 'Offers', 'benefits.url': [{ url: '/offers' }] },
    { title: 'Cleared selection', url: '/previous', 'benefits.url': [] },
    { title: 'Cleared URL', url: '/old', 'benefits.url': null },
    { title: 'Cleared source', url: '/offers', url__type: 'offers_link', 'benefits.url__type': null, 'benefits.url': '' },
    { title: 'Invalid', 'benefits.url': 'javascript:void(0)' },
  ];
  assert.deepEqual(readStoreBenefits({ benefits: rows }, 'en', base).benefits.map(item => item.href),
    [base + 'offers', '', '', '', '']);
});

test('benefit icons reuse a host font or register one document font from the shadow stylesheet', async t => {
  const { prepareIconFont } = await server.ssrLoadModule('/src/components/rihanna-benefits/icons.ts');
  const fonts = new Set();
  const link = { ownerDocument: { fonts }, href: 'https://cdn.example/fonts/icons.css' };
  const existing = { family: '"SallaIcons"', load: t.mock.fn(async () => {}) };
  fonts.add(existing);
  assert.equal(await prepareIconFont(link), true);
  assert.equal(existing.load.mock.callCount(), 1);
  fonts.clear();

  class Rule {
    style = { getPropertyValue: key => key === 'font-family' ? 'sallaicons' : 'url(./icons.woff2) format("woff2")' };
  }
  class Face {
    constructor(family, source) { this.family = family; this.source = source; }
    async load() {}
  }
  const previous = { FontFace: globalThis.FontFace, CSSFontFaceRule: globalThis.CSSFontFaceRule };
  Object.assign(globalThis, { FontFace: Face, CSSFontFaceRule: Rule });
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  });
  link.sheet = { cssRules: [new Rule()] };
  assert.deepEqual(await Promise.all([prepareIconFont(link), prepareIconFont(link)]), [true, true]);
  assert.equal(fonts.size, 1);
  assert.equal([...fonts][0].source, 'url("https://cdn.example/fonts/icons.woff2") format("woff2")');

  fonts.clear();
  t.mock.method(Face.prototype, 'load', async () => { throw new Error('Font unavailable'); });
  assert.equal(await prepareIconFont(link), false);
  assert.equal(fonts.size, 0);
});

test('saving and reopening benefit links preserves row order, destinations and cleared pickers', async t => {
  const { name, fields } = definition;
  const rows = [
    { 'benefits.title': 'Returns', 'benefits.url__type': [{ value: 'pages' }], 'benefits.url': [{ value: 41, label: 'Return policy' }] },
    { 'benefits.title': 'Contact', 'benefits.url__type': 'custom', 'benefits.url': 'https://studio.example/help' },
    { 'benefits.title': 'Cleared', 'benefits.url__type': [{ value: 'products' }], 'benefits.url': [] },
  ];
  const records = new Map();
  const storage = { getItem: key => records.get(key), setItem: (key, value) => records.set(key, value) };
  const schemaKey = 'form-builder::' + name, dataKey = 'form-builder::data_' + name;
  storage.setItem(dataKey, JSON.stringify({ benefits: rows, preset: [{ value: 'editorial' }] }));
  const editor = { localStorage: storage, fetch: async (_, init) => JSON.parse(init.body) };
  installTemplateSaveCompatibility(editor);
  const template = await editor.fetch('/__salla_demo/templates', { method: 'POST',
    body: JSON.stringify({ components: [{ name, fields }] }) });
  const snapshot = template.components[0].fields;
  storage.setItem(schemaKey, JSON.stringify(snapshot));
  storage.setItem(dataKey, JSON.stringify(Object.fromEntries(snapshot.map(field => [field.id, field.value]))));
  restoreEditorFields(name, fields, storage);
  const reopened = JSON.parse(storage.getItem(dataKey));
  assert.equal(reopened.preset, 'editorial');
  assert.deepEqual(JSON.parse(storage.getItem(schemaKey)).find(f => f.id === 'benefits').value, reopened.benefits);
  assert.deepEqual(reopened.benefits.map(row => row['benefits.url__type']), ['pages', 'custom', 'products']);
  const originalWindow = globalThis.window;
  globalThis.window = { Salla: { url: { get: path => base + 'ar/' + path } } };
  t.after(() => { if (originalWindow === undefined) delete globalThis.window; else globalThis.window = originalWindow; });
  const { benefits } = readStoreBenefits(reopened, 'en', base);
  assert.deepEqual(benefits.map(item => [item.title, item.href]), [
    ['Returns', base + 'ar/redirect/pages/41'], ['Contact', 'https://studio.example/help'], ['Cleared', ''],
  ]);
});
