import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';
import { restoreEditorFields } from '../preview/editor-fields.js';
import { installTemplateSaveCompatibility } from '../preview/template-save.js';

const base = 'https://shop.example/';
let definition, readTestimonials, server;
before(async () => {
  const manifest = JSON.parse(await readFile(new URL('../twilight-bundle.json', import.meta.url)));
  definition = manifest.components.find(component => component.name === 'rihanna-testimonials');
  server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, hmr: false, watch: null } });
  ({ readTestimonials } = await server.ssrLoadModule('/src/components/rihanna-testimonials/settings.ts'));
});
after(() => server?.close());

test('a new section starts empty and its optional presentation switches are off', () => {
  const field = id => definition.fields.find(f => f.id === id);
  const collection = field('testimonials');
  assert.equal(collection.minLength, 1);
  assert.equal(collection.maxLength, 12);
  assert.deepEqual(collection.value, [{}]);
  assert.deepEqual(readTestimonials(collection.value, 'ar', base), []);
  for (const id of ['autoplay', 'glass_cards', 'center_header']) assert.equal(field(id).value, false);
});

test('only complete, attributed quotes count toward the twelve displayed testimonials', () => {
  const quote = { name: { ar: 'لينا', en: 'Lina' }, quote: { ar: 'خدمة ممتازة', en: 'Great service' },
    context: { en: 'Designer' }, avatar: [{ url: '/lina.webp', alt: { en: 'Lina' } }] };
  const flat = Object.fromEntries(Object.entries(quote).map(([key, value]) => ['testimonials.' + key, value]));
  for (const collection of [[quote], [flat], { testimonials: [{ testimonials: [quote] }] }]) {
    assert.deepEqual(readTestimonials(collection, 'ar', base), [
      { name: 'لينا', quote: 'خدمة ممتازة', context: 'Designer', avatar: base + 'lina.webp' },
    ]);
    assert.equal(readTestimonials(collection, 'en', base)[0].quote, 'Great service');
  }
  const missing = [null, {}, { name: 'Lina' }, { quote: 'Customer quote' }, { name: '  ', quote: 'No author' }];
  const valid = Array.from({ length: 14 }, (_, index) => ({ name: 'Customer ' + index, quote: 'A quote', avatar: '#' }));
  const saved = readTestimonials([...missing, ...valid], 'en', base);
  assert.deepEqual(saved.map(item => item.name), valid.slice(0, 12).map(item => item.name));
  assert.ok(saved.every(item => item.context === '' && item.avatar === ''));
});

test('a named template reopens with its quote order, avatar upload, colors and native page destination', async () => {
  const { name, fields } = definition;
  const avatar = { url: '/uploads/lina.webp', alt: { ar: 'لينا', en: 'Lina' } };
  const rows = [
    { 'testimonials.name': 'نور', 'testimonials.quote': { ar: 'تجربة رائعة', en: 'Great experience' } },
    { 'testimonials.name': { ar: 'لينا', en: 'Lina' }, 'testimonials.quote': 'Fast service',
      'testimonials.context': 'Returning customer', 'testimonials.avatar': avatar },
  ];
  const page = [{ value: 42, label: 'Customer stories' }];
  const submitted = { testimonials: rows, section_heading_color: '#713649', glass_cards: true,
    section_color_mode: [{ value: 'custom' }], section_button_style: [{ value: 'outlined' }],
    action_label: { ar: 'قصص العملاء', en: 'Customer stories' }, action_url: page, action_url__type: [{ value: 'pages' }] };
  const configured = fields.map(field => {
    if (field.format === 'switch' && field.id in submitted) return { ...field, selected: submitted[field.id] };
    if (field.id in submitted && field.type !== 'items') return { ...field, value: submitted[field.id] };
    return field;
  });
  const schemaKey = 'form-builder::' + name, dataKey = 'form-builder::data_' + name;
  const records = new Map([[dataKey, JSON.stringify(submitted)]]);
  const storage = { getItem: key => records.get(key), setItem: (key, value) => records.set(key, value) };
  const editor = { localStorage: storage, fetch: async (_, init) => JSON.parse(init.body),
    getComponentData: () => JSON.stringify({ action_url: base + 'redirect/pages/42' }),
    Salla: { url: { get: () => base } }, document: { createElement: () => ({ set innerHTML(value) { this.value = value; } }) } };
  installTemplateSaveCompatibility(editor);
  const saved = await editor.fetch('/__salla_demo/templates', { method: 'POST',
    body: JSON.stringify({ name: 'service-inquiry', components: [{ name, fields: configured }] }) });
  const snapshot = saved.components[0].fields;
  const values = Object.fromEntries(snapshot.map(field => [field.id, field.value]));
  assert.equal(values.action_url, 'redirect/pages/42');
  storage.setItem(schemaKey, JSON.stringify(snapshot));
  storage.setItem(dataKey, JSON.stringify(values));
  restoreEditorFields(name, fields, storage);
  const reopened = JSON.parse(storage.getItem(dataKey));
  assert.deepEqual(reopened.testimonials, rows);
  assert.deepEqual(reopened.action_label, submitted.action_label);
  assert.deepEqual(reopened.action_url, page);
  assert.equal(reopened.action_url__type[0].value, 'pages');
  assert.equal(reopened.glass_cards, true);
  assert.equal(reopened.section_color_mode, 'custom');
  assert.equal(reopened.section_button_style, 'outlined');
  assert.equal(reopened.section_heading_color, '#713649');
  const quotes = readTestimonials(reopened.testimonials, 'en', base);
  assert.deepEqual(quotes.map(item => item.name), ['نور', 'Lina']);
  assert.equal(quotes[1].avatar, base + 'uploads/lina.webp');
});
