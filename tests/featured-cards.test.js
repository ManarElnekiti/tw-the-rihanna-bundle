import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { installTemplateSaveCompatibility } from '../preview/template-save.js';
import { restoreEditorFields } from '../preview/editor-fields.js';

let server, readCards, cardLayout, definition;
const base = 'https://shop.example/';
before(async () => {
  server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, hmr: false, watch: null } });
  ({ readCards, cardLayout } = await server.ssrLoadModule('/src/components/rihanna-visual-links/settings.ts'));
  const manifest = JSON.parse(await readFile(new URL('../twilight-bundle.json', import.meta.url)));
  definition = manifest.components.find(component => component.name === 'rihanna-visual-links');
});
after(() => server?.close());

test('each card uses the same bilingual content across live, nested and saved collections', () => {
  const fields = { title: { ar: 'استشارة', en: 'Consultation' }, description: '30 minutes',
    image: { src: '/photo.jpg', alt: { en: 'Studio' } }, url: { url: '/book' }, cta_label: 'Book' };
  const expected = { title: 'استشارة', description: '30 minutes', image: base + 'photo.jpg',
    alt: 'Studio', href: base + 'book', cta: 'Book' };
  const prefixed = Object.fromEntries(Object.entries(fields).map(([key, value]) => ['links.' + key, value]));
  for (const rows of [[fields], [prefixed], { links: [{ links: fields }] }]) {
    assert.deepEqual(readCards(rows, 'ar', base), [expected]);
    assert.equal(readCards(rows, 'en', base)[0].title, 'Consultation');
  }
  assert.deepEqual(readCards([null, {}, { url: '#' }, { image: '#' }, { cta_label: 'Orphan label' }], 'en', base), []);
  assert.equal(readCards(Array(12).fill(fields), 'ar', base).length, 8);
  const [staticCard] = readCards([{ title: 'Visible', url: 'javascript:void(0)', cta_label: 'Open' }], 'en', base);
  assert.equal(staticCard.href, '');
  assert.equal(staticCard.cta, '');
  assert.equal(readCards([{ title: 'Cleared', url: base + 'redirect/products/null' }], 'en', base)[0].href, '');
});

test('only the three rail layouts honor a saved rail selection', () => {
  const field = id => definition.fields.find(f => f.id === id);
  const variants = field('preset').options.map(o => o.value);
  assert.equal(variants.length, 7);
  for (const preset of variants) {
    const eligible = ['compact-media', 'portrait-collection', 'landscape-overlay'].includes(preset);
    assert.deepEqual(cardLayout({ preset: [{ value: preset }], display_mode: 'rail' }, 6), { preset, rail: eligible });
    assert.equal(cardLayout({ preset, display_mode: 'fixed' }, 8).rail, false);
  }
  assert.deepEqual(cardLayout({ preset: 'mosaic', display_mode: 'rail' }, 5), { preset: 'compact-media', rail: false });
  assert.equal(cardLayout({ display_mode: 'rail' }, 1).rail, false);
  assert.equal(field('autoplay').value, false);
  for (const id of ['mobile_cards', 'autoplay']) {
    assert.deepEqual(field(id).conditions, [{ id: 'display_mode', operation: '=', value: 'rail' }]);
  }
  for (const f of definition.fields.filter(f => f.type === 'items')) assert.equal(f.value, f.selected[0].value);
});

test('old card settings reopen with current Arabic labels and the saved layout and mobile choice', async () => {
  const { name, fields } = definition;
  const retired = ['eyebrow', 'section_link_color', 'section_icon_color'];
  const oldChoice = { label: 'بطاقتان وربع', value: 'two', key: 'saved-key' };
  const oldHint = 'يستخدم العنوان والأسئلة لون المتجر الأساسي. يمكنك اختيار لون مستقل لكلٍّ منهما.';
  const saved = fields.map(f => {
    if (f.id === 'preset') return { ...f, format: 'dropdown-list', selected: f.options.filter(o => o.value === 'landscape-overlay') };
    if (f.id === 'mobile_cards') return { ...f, selected: [{ label: 'بطاقة وثلاثة أرباع', value: 'one' }] };
    if (f.id === 'section_color_mode') return { ...f, description: oldHint };
    return f;
  }).concat(retired.map(id => ({ id, value: 'previous' })));
  const key = 'form-builder::' + name, dataKey = 'form-builder::data_' + name;
  const data = { ...Object.fromEntries(retired.map(id => [id, 'previous'])), mobile_cards: [oldChoice] };
  const cache = new Map([[key, JSON.stringify(saved)], [dataKey, JSON.stringify(data)]]);
  const storage = { getItem: id => cache.get(id), setItem: (id, value) => cache.set(id, value) };
  const editor = { localStorage: storage, customComponentsRaw: { [name]: definition }, fetch: async (_, init) => JSON.parse(init.body) };
  installTemplateSaveCompatibility(editor);
  const reopened = JSON.parse(cache.get(key)), flat = JSON.parse(cache.get(dataKey));
  const field = id => reopened.find(f => f.id === id);
  assert.equal(field('center_header').label, 'توسيط المحتوى');
  assert.equal(field('section_heading_color').label, 'لون العنوان');
  assert.deepEqual(field('mobile_cards').options.map(o => o.label), ['بطاقة', 'بطاقتان']);
  assert.deepEqual(field('mobile_cards').selected, [field('mobile_cards').options[1]]);
  assert.deepEqual(flat.mobile_cards, field('mobile_cards').selected);
  for (const id of retired) assert.ok(!field(id) && !(id in flat));
  assert.ok(!cache.get(key).includes(oldHint));
  assert.equal(field('preset').format, 'radio-list');
  const template = await editor.fetch('/__salla_demo/templates', { method: 'POST',
    body: JSON.stringify({ components: [{ name, fields: reopened }] }) });
  assert.equal(template.components[0].fields.find(f => f.id === 'preset').value, 'landscape-overlay');
});

test('a successful native radio save reopens the same drawer from the saved choice', async () => {
  const { name, fields } = definition;
  const preset = fields.find(f => f.id === 'preset');
  const chosen = preset.options.find(o => o.value === 'editorial-landscape');
  const key = 'form-builder::' + name, dataKey = 'form-builder::data_' + name;
  const records = new Map();
  const editor = new EventTarget();
  let active = true, onDrawerChange;
  const drawer = { currentComponent: name, classList: { contains: () => active } };
  Object.assign(editor, {
    customComponentsRaw: { [name]: definition }, customElements: { whenDefined: () => Promise.resolve() },
    document: { getElementById: () => drawer }, fetch: async () => {},
    localStorage: { getItem: k => records.get(k), setItem: (k, v) => records.set(k, v) },
    MutationObserver: class {
      constructor(callback) { onDrawerChange = callback; }
      observe() {}
    },
  });
  installTemplateSaveCompatibility(editor);
  await Promise.resolve();
  active = false;
  onDrawerChange();
  assert.equal(drawer.currentComponent, name); // Closing an unsaved drawer keeps its draft.

  active = true;
  const submitted = [{ value: chosen.value, label: chosen.label }];
  editor.dispatchEvent(new CustomEvent('FormBuilder::form-builder-3::request-success', {
    detail: { 'twilight-bundles-component-name': name, preset: submitted },
  }));
  onDrawerChange();
  assert.equal(drawer.currentComponent, name);
  records.set(key, JSON.stringify([{ ...preset, selected: submitted }]));
  records.set(dataKey, JSON.stringify({ preset: submitted }));
  active = false;
  onDrawerChange();
  assert.equal(drawer.currentComponent, null);
  const reopened = JSON.parse(records.get(key)).find(f => f.id === 'preset');
  assert.equal(reopened.value, chosen.value);
  assert.deepEqual(reopened.selected, [chosen]);
});

test('a saved template with a scalar preset uses it in both the drawer and the next template save', async () => {
  const { name, fields } = definition;
  const preset = fields.find(f => f.id === 'preset');
  const chosen = preset.options.find(o => o.value === 'portrait-collection');
  const key = 'form-builder::' + name, dataKey = 'form-builder::data_' + name;
  const records = new Map([[key, JSON.stringify([preset])], [dataKey, JSON.stringify({ preset: chosen.value })]]);
  const editor = { customComponentsRaw: { [name]: definition },
    localStorage: { getItem: k => records.get(k), setItem: (k, v) => records.set(k, v) },
    fetch: async (_, init) => JSON.parse(init.body) };
  installTemplateSaveCompatibility(editor);
  const reopened = JSON.parse(records.get(key)).find(f => f.id === 'preset');
  assert.deepEqual(reopened.selected, [chosen]);
  assert.equal(reopened.value, chosen.value);
  const saved = await editor.fetch('/__salla_demo/templates', { method: 'POST',
    body: JSON.stringify({ components: [{ name, fields: [preset] }] }) });
  assert.deepEqual(saved.components[0].fields[0], reopened);
});

test('each card picker reopens from its own submitted source and value, including cleared links', () => {
  const { name, fields } = definition;
  const collection = fields.find(field => field.id === 'links');
  const key = 'form-builder::' + name, dataKey = 'form-builder::data_' + name;
  const rows = [
    { 'links.title': 'About', 'links.url__type': [{ value: 'pages' }], 'links.url': [{ value: 19, label: 'About us' }] },
    { 'links.title': 'Booking', 'links.url__type': [{ value: 'custom' }], 'links.url': 'https://example.org/book' },
    { 'links.title': 'Offers', 'links.url__type': 'offers_link', 'links.url': 0 },
    { 'links.title': 'Cleared', 'links.url__type': [{ value: 'products' }], 'links.url': [] },
  ];
  const stale = [{ 'links.url__type': 'custom', 'links.url': 'https://example.org/old' }];
  const records = new Map([[key, JSON.stringify([{ ...collection, value: stale }])],
    [dataKey, JSON.stringify({ links: rows })]]);
  const storage = { getItem: k => records.get(k), setItem: (k, v) => records.set(k, v) };
  const reopen = () => {
    restoreEditorFields(name, fields, storage);
    return JSON.parse(records.get(key)).find(f => f.id === 'links').value;
  };
  const expected = rows.map((row, i) => ({ ...row, 'links.url__type': ['pages', 'custom', 'offers_link', 'products'][i] }));
  assert.deepEqual(reopen(), expected);
  records.delete(dataKey);
  records.set(key, JSON.stringify([{ ...collection, value: rows }]));
  assert.deepEqual(reopen(), expected); // Older saved schemas can be the only copy.
  records.set(dataKey, JSON.stringify({ links: [] }));
  assert.deepEqual(reopen(), []);
});

test('saving and reopening a named template retains reordered card media, translations, destinations and colors', async t => {
  const fields = definition.fields;
  const image = { url: '/rihanna-preview-media/upload.webp', alt: { ar: 'صورة', en: 'Photo' } };
  const rows = [{ 'links.title': { ar: 'عرض', en: 'Offer' }, 'links.image': image,
    'links.url': [{ value: 73, label: 'Product' }], 'links.url__type': [{ value: 'products' }] },
    { 'links.title': 'Services', 'links.url': 'https://studio.example/book', 'links.url__type': 'custom' }];
  const cache = new Map();
  const storage = { getItem: key => cache.get(key), setItem: (key, value) => cache.set(key, value) };
  const name = definition.name;
  const editor = { localStorage: storage, fetch: async (_url, init) => JSON.parse(init.body) };
  installTemplateSaveCompatibility(editor);
  const configured = fields.map(f => f.id === 'links' ? { ...f, value: [{ 'links.title': 'Old row' }] }
    : f.id === 'display_mode' ? { ...f, selected: f.options.filter(o => o.value === 'rail') }
    : f.id === 'section_heading_color' ? { ...f, value: '#654321' } : f);
  storage.setItem('form-builder::data_' + name, JSON.stringify({ links: rows }));
  const template = await editor.fetch('/__salla_demo/templates', {
    method: 'POST', body: JSON.stringify({ components: [{ name, fields: configured }] }),
  });
  const saved = template.components[0].fields;
  storage.setItem('form-builder::' + name, JSON.stringify(saved));
  storage.setItem('form-builder::data_' + name, JSON.stringify(Object.fromEntries(saved.map(f => [f.id, f.value]))));
  restoreEditorFields(name, fields, storage);
  const reopened = JSON.parse(storage.getItem('form-builder::data_' + name));
  assert.deepEqual(reopened.links, [{ ...rows[0], 'links.url__type': 'products' }, rows[1]]);
  assert.deepEqual(JSON.parse(storage.getItem('form-builder::' + name)).find(f => f.id === 'links').value, reopened.links);
  assert.equal(reopened.display_mode, 'rail');
  assert.equal(reopened.section_heading_color, '#654321');
  const previousWindow = globalThis.window;
  globalThis.window = { Salla: { url: { get: path => base + 'ar/' + path } } };
  t.after(() => { if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow; });
  const cards = readCards(reopened.links, 'en', base);
  assert.equal(cards[0].href, base + 'ar/redirect/products/73');
  assert.equal(cards[0].alt, 'Photo');
  assert.equal(cards[1].href, 'https://studio.example/book');
  assert.equal(readCards([{ title: 'Offers', url: 0, url__type: 'offers_link' }], 'en', base)[0].href, base + 'ar/offers');
  assert.equal(readCards([{ title: 'Cleared', url: [], url__type: [{ value: 'products' }] }], 'en', base)[0].href, '');
});
