import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';
import { installTemplateSaveCompatibility } from '../preview/template-save.js';

const base = 'https://merchant.example/';
let definition, readProductFeatures, server, actionUrl;
before(async () => {
  const manifest = JSON.parse(await readFile(new URL('../twilight-bundle.json', import.meta.url)));
  definition = manifest.components.find(component => component.name === 'rihanna-product-features');
  server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, hmr: false, watch: null } });
  ({ readProductFeatures } = await server.ssrLoadModule('/src/components/rihanna-product-features/settings.ts'));
  ({ actionUrl } = await server.ssrLoadModule('/src/shared/settings.ts'));
});
after(() => server?.close());

test('the editor starts with an empty feature and offers three working layouts', () => {
  const field = id => definition.fields.find(f => f.id === id);
  const rows = field('features');
  assert.equal(rows.maxLength, 4);
  const empty = readProductFeatures({ features: rows.value }, 'ar', base);
  assert.deepEqual(empty.features, []);
  assert.equal(empty.image, undefined);
  assert.equal(empty.layout, field('preset').value);
  assert.equal(empty.focus, 'center');
  const layouts = field('preset').options;
  assert.deepEqual(layouts.map(o => o.value), ['centered-features', 'media-start-grid', 'media-start-list']);
  for (const preset of layouts) {
    const choice = readProductFeatures({ preset: [preset], image_focus: [{ value: 'left' }] }, 'ar', base);
    assert.equal(choice.layout, preset.value);
    assert.equal(choice.focus, 'left');
  }
});

test('saved, live and nested rows retain localized text, image descriptions, and merchant order', () => {
  const image = [{ url: '/feature.webp', alt: { ar: 'تفصيل', en: 'Detail' } }];
  const data = { features: { features: [null, { 'features.title': { ar: 'الأولى', en: 'First' } },
    { features: [{ title: { ar: 'الثانية' }, image }] }, { description: 'Third' }, { image }, { title: 'Fifth' }] } };
  const { features } = readProductFeatures(data, 'en', base);
  assert.equal(features.length, 4);
  assert.deepEqual(features.map(row => row.title || row.description || row.image.alt), ['First', 'الثانية', 'Third', 'Detail']);
  assert.equal(features[1].image.src, base + 'feature.webp');
  assert.equal(readProductFeatures(data, 'ar', base).features[1].image.alt, 'تفصيل');
});

test('absent or failed images preserve text and drop image-only rows that cannot display', () => {
  const data = { image: '/product.webp', features: [ { image: '/icon.webp' },
    { image: '/icon.webp', description: { ar: 'يبقى الوصف' } }, { image: '#' }] };
  const failed = new Set([base + 'icon.webp', base + 'product.webp']);
  const result = readProductFeatures(data, 'ar', base, failed);
  assert.equal(result.image, undefined);
  assert.deepEqual(result.features, [{ image: undefined, title: '', description: 'يبقى الوصف' }]);
  assert.equal(actionUrl('#', base), '');
  assert.equal(actionUrl('/ar/redirect/products/null', base), '');
  assert.equal(actionUrl('/ar/redirect/products/42', base), base + 'ar/redirect/products/42');
});

test('a named template retains its features, saved side, layout and custom-color choices', async () => {
  const featureRows = [{ 'features.title': { ar: 'ناعمة', en: 'Soft' }, 'features.image': '/soft.webp' }];
  const data = { features: featureRows, preset: [{ value: 'media-start-list' }],
    section_color_mode: [{ value: 'custom' }], image_focus: [{ value: 'right' }], section_text_color: '#124555' };
  const fields = definition.fields.map(field => field.id === 'features' || field.id === 'section_text_color'
    ? { ...field, value: data[field.id] } : field);
  const editor = { localStorage: { getItem: () => JSON.stringify(data) }, fetch: async (_, init) => JSON.parse(init.body) };
  installTemplateSaveCompatibility(editor);
  const template = await editor.fetch('/__salla_demo/templates', {
    method: 'POST', body: JSON.stringify({ components: [{ ...definition, fields }] }),
  });
  const values = Object.fromEntries(template.components[0].fields.map(f => [f.id, f.value]));
  assert.equal(values.section_color_mode, 'custom');
  assert.equal(values.section_text_color, '#124555');
  const result = readProductFeatures(values, 'ar', base);
  assert.equal(result.layout, 'media-start-list');
  assert.equal(result.focus, 'right');
  assert.equal(result.features[0].title, 'ناعمة');
  assert.equal(result.features[0].image.src, base + 'soft.webp');
});
