import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';
import { restoreEditorFields } from '../preview/editor-fields.js';
import { installTemplateSaveCompatibility } from '../preview/template-save.js';

const base = 'https://merchant.example/';
const name = 'rihanna-inspiration-board';
let definition, readBoardTiles, boardPalette, server;

before(async () => {
  const manifest = JSON.parse(await readFile(new URL('../twilight-bundle.json', import.meta.url)));
  definition = manifest.components.find(component => component.name === name);
  server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, hmr: false, watch: null } });
  ({ readBoardTiles, boardPalette } = await server.ssrLoadModule('/src/components/rihanna-inspiration-board/settings.ts'));
});
after(() => server?.close());

test('a pale store primary keeps its original offer hue and uses dark offer text', () => {
  const store = { '--color-primary': '#ccffec' };
  const host = { ownerDocument: { defaultView: { getComputedStyle: () => ({ getPropertyValue: key => store[key] ?? '' }) } } };
  const automatic = boardPalette(host, false, { section_color_mode: 'auto', offer_background: '#660066' });
  assert.equal(automatic['--board-offer'], '#ccffec');
  assert.equal(automatic['--board-offer-ink'], '#000000');
  const custom = { section_color_mode: 'custom', intro_background: '#101316', section_heading_color: '#ffffff' };
  const palette = boardPalette(host, false, custom);
  assert.equal(palette['--board-intro-heading'], '#ffffff');
  assert.equal(palette['--board-story'], automatic['--board-story']);
  assert.notEqual(boardPalette(host, true, custom)['--board-intro'], palette['--board-intro']);
  store['--color-primary'] = '#ffffff';
  const monochrome = boardPalette(host, false);
  assert.equal(new Set(['--rb-surface', '--board-intro', '--board-story', '--board-offer']
    .map(key => monochrome[key])).size, 4);
  assert.equal(boardPalette(host, false, { section_color_mode: 'custom', offer_background: '#fff' })['--board-offer'], '#ffffff');
});

test('the seven board tiles localize their content and keep the same reading order', () => {
  const config = {
    eyebrow: 'Expert', title: { ar: 'روتين العناية', en: 'Care routine' },
    feature_image: [{ url: '/routine.webp', alt: { ar: 'المرآة', en: 'Mirror' } }], feature_title: 'Morning',
    story_image: '/rose.webp', story_title: 'Ingredients', story_link_label: { ar: 'اقرئي القصة', en: 'Read the story' },
    story_url: '/story', offer_value: '15%', offer_caption: 'For new members', offer_url: '/rewards',
    photo_1: '/room.webp', photo_2: '/petals.webp', photo_3: '/serum.webp',
  };
  for (const lang of ['ar', 'en']) {
    const tiles = readBoardTiles(config, lang, base);
    assert.deepEqual(tiles.map(tile => tile.slot), ['intro', 'feature', 'story', 'photo-1', 'photo-2', 'offer', 'photo-3']);
    assert.equal(tiles[0].title, config.title[lang]);
    assert.deepEqual(tiles[1].image, { src: base + 'routine.webp', alt: config.feature_image[0].alt[lang] });
    assert.equal(tiles[2].linkLabel, config.story_link_label[lang]);
    assert.equal(tiles[2].href, base + 'story');
    const [details] = readBoardTiles({ story_title: 'Ingredients', story_url: '/story' }, lang, base);
    assert.equal(details.linkLabel, undefined);
    assert.equal(details.href, base + 'story');
    const [photo] = readBoardTiles({ story_image: '/detail.webp', story_url: '/story' }, lang, base);
    assert.equal(photo.href, base + 'story');
    assert.equal(photo.linkLabel, undefined);
    assert.equal(tiles[5].value, '15%');
    assert.equal(tiles[5].href, base + 'rewards');
  }
});

test('incomplete or failed media leaves only tiles with usable content', () => {
  assert.equal(definition.title, 'شبكة الصور');
  const defaults = Object.fromEntries(definition.fields.map(field => [field.id, field.value]));
  assert.deepEqual(readBoardTiles(defaults, 'ar', base), []);
  const tiles = readBoardTiles({
    feature_image: '/failed.webp', feature_title: 'Saved caption', feature_url: '/routine',
    story_image: '/story.webp', offer_url: '/rewards', photo_1: '/failed.webp', photo_2: '/retained.webp', photo_3: '#',
  }, 'en', base, new Set([base + 'failed.webp']));
  assert.deepEqual(tiles.map(tile => tile.slot), ['feature', 'story', 'photo-2']);
  assert.ok(!tiles[0].image);
  assert.equal(tiles[0].title, 'Saved caption');
  assert.equal(tiles[0].href, base + 'routine');
  assert.equal(tiles[1].image.src, base + 'story.webp');
  assert.equal(tiles[2].image.src, base + 'retained.webp');
  const [imageOnly, story] = readBoardTiles({
    feature_image: '/routine.webp', feature_url: '/routine',
    story_title: 'Ingredients', story_url: 'javascript:void(0)', story_link_label: 'Read more',
  }, 'en', base);
  assert.ok(!imageOnly.href);
  assert.ok(!story.href);
});

test('board settings retain link sources, uploads, translations and independent tile backgrounds', async t => {
  const backgrounds = { intro_background: '#cef6ec', story_background: '#e8c9ef', offer_background: '#294454' };
  for (const id of Object.keys(backgrounds)) {
    const field = definition.fields.find(field => field.id === id);
    assert.equal(field.format, 'color');
    assert.equal(field.value, null);
    assert.equal(field.class, 'rb-inspiration-board-custom-color');
  }
  const data = {
    feature_title: 'Morning', feature_image: [{ url: '/brush.webp', alt: 'Brush' }],
    feature_url: [{ value: 41, label: 'Brush' }], feature_url__type: [{ value: 'products' }],
    story_title: { ar: 'القصة', en: 'The story' }, story_url: '/our-story', story_url__type: [{ value: 'custom' }],
    offer_value: '15%', offer_url: [{ value: 52, label: 'Membership' }], offer_url__type: [{ value: 'pages' }],
    section_color_mode: [{ value: 'custom' }], ...backgrounds,
  };
  const dataKey = 'form-builder::data_' + name;
  const records = new Map([[dataKey, JSON.stringify(data)]]);
  const storage = { getItem: key => records.get(key), setItem: (key, value) => records.set(key, value) };
  const url = { get: path => base + path };
  const editor = { localStorage: storage, fetch: async (_, init) => JSON.parse(init.body), Salla: { url },
    getComponentData: () => JSON.stringify({ feature_url: base + 'redirect/products/41', offer_url: base + 'redirect/pages/52' }),
    document: { createElement: () => ({ set innerHTML(text) { this.value = text; } }) } };
  const previous = globalThis.window;
  globalThis.window = { Salla: { url } };
  t.after(() => { if (previous === undefined) delete globalThis.window; else globalThis.window = previous; });
  await installTemplateSaveCompatibility(editor);
  const configured = definition.fields.map(field => ({ ...field, value: data[field.id] ?? field.value }));
  const saved = await editor.fetch('/__salla_demo/templates', { method: 'POST',
    body: JSON.stringify({ components: [{ name, fields: configured }] }) });
  const fields = saved.components[0].fields;
  const values = Object.fromEntries(fields.map(field => [field.id, field.value]));
  assert.deepEqual([values.feature_url, values.story_url, values.offer_url], ['redirect/products/41', '/our-story', 'redirect/pages/52']);
  storage.setItem('form-builder::' + name, JSON.stringify(fields));
  storage.setItem(dataKey, JSON.stringify(values));
  restoreEditorFields(name, definition.fields, storage);
  const reopened = JSON.parse(storage.getItem(dataKey));
  assert.deepEqual(reopened.feature_image, data.feature_image);
  assert.deepEqual(reopened.story_title, data.story_title);
  for (const id of ['feature_url', 'story_url', 'offer_url']) assert.deepEqual(reopened[id], data[id]);
  for (const config of [values, reopened]) {
    assert.equal(config.section_color_mode, 'custom');
    for (const [id, color] of Object.entries(backgrounds)) assert.equal(config[id], color);
    assert.deepEqual(readBoardTiles(config, 'en', base).map(tile => tile.href),
      [base + 'redirect/products/41', base + 'our-story', base + 'redirect/pages/52']);
  }
});
