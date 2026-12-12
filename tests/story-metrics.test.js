import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';
import { restoreEditorFields } from '../preview/editor-fields.js';
import { installTemplateSaveCompatibility } from '../preview/template-save.js';

const base = 'https://merchant.example/';
let definition, readStoryMetrics, server;

before(async () => {
  const manifest = JSON.parse(await readFile(new URL('../twilight-bundle.json', import.meta.url)));
  definition = manifest.components.find(item => item.name === 'rihanna-story-metrics');
  server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, hmr: false, watch: null } });
  ({ readStoryMetrics } = await server.ssrLoadModule('/src/components/rihanna-story-metrics/settings.ts'));
});
after(() => server?.close());

test('the three presets start with editable placeholders and no fabricated figures', () => {
  const fields = Object.fromEntries(definition.fields.map(field => [field.id, field]));
  const defaults = Object.fromEntries(definition.fields.map(field => [field.id, field.value]));
  assert.deepEqual(new Set(fields.preset.options.map(option => option.value)), new Set(['story', 'metrics', 'composition']));
  assert.equal(fields.metrics.minLength, 0);
  assert.equal(fields.metrics.maxLength, 4);
  for (const id of ['metrics.value', 'metrics.label']) {
    const field = fields.metrics.fields.find(child => child.id === id);
    assert.equal(field.required, false);
    assert.equal(field.minLength, 0);
  }
  for (const lang of ['ar', 'en']) {
    const result = readStoryMetrics(defaults, lang, base);
    assert.equal(result.layout, 'story');
    assert.equal(result.title, '');
    assert.deepEqual(result.metrics.map(row => row.value), ['—', '—']);
    for (const row of result.metrics) assert.match(row.label, lang === 'ar' ? /\p{Script=Arabic}/u : /[a-z]/i);
    const blankRow = { 'metrics.value': '', 'metrics.label': { ar: '', en: '' }, 'metrics.suffix': '%' };
    const textOnly = readStoryMetrics({ ...defaults, metrics: [blankRow] }, lang, base);
    assert.deepEqual(textOnly.metrics, []);
    assert.equal(textOnly.title, result.title);
    assert.equal(textOnly.description, result.description);
  }
});

test('an optional story title stays blank until supplied in the current language', () => {
  const field = definition.fields.find(item => item.id === 'title');
  assert.equal(field.required, false);
  assert.equal(field.value, null);
  const titleFor = (title, lang) => readStoryMetrics({ title }, lang, base).title;
  for (const lang of ['ar', 'en']) {
    for (const title of [undefined, null, '', '   ', {}]) assert.equal(titleFor(title, lang), '');
    assert.equal(titleFor('  Studio  ', lang), 'Studio');
  }
  const saved = { ar: '', en: 'Our story in numbers' };
  assert.equal(titleFor(saved, 'ar'), '');
  assert.equal(titleFor(saved, 'en'), saved.en);
  assert.equal(titleFor({ en: saved.en }, 'ar'), '');
  assert.equal(titleFor({ ar: ' قصتنا ', en: '  ' }, 'en'), '');
  assert.equal(titleFor({ ar: ' قصتنا ' }, 'ar'), 'قصتنا');
});

test('four complete metrics retain zero, formatting, suffixes and merchant order', () => {
  const rows = [null, { suffix: '%' }, { value: '100' }, { value: 0, label: { ar: 'مرتجعات', en: 'Returns' } },
    { 'metrics.value': '٧٥٫٥', 'metrics.suffix': '٪', 'metrics.label': { en: 'Repeat orders' } },
    { value: 'obsolete', 'metrics.value': '', label: 'Cleared' },
    { metrics: [{ value: '1,200', suffix: '+', label: 'Orders' }] },
    { value: '08', label: 'Years' }, { value: '11', label: 'Extra' }];
  const { metrics } = readStoryMetrics({ metrics: { metrics: rows } }, 'ar', base);
  assert.deepEqual(metrics.map(row => [row.value, row.suffix, row.label]), [
    ['0', '', 'مرتجعات'], ['٧٥٫٥', '٪', 'Repeat orders'], ['1,200', '+', 'Orders'], ['08', '', 'Years'],
  ]);
  assert.deepEqual(readStoryMetrics({ metrics: rows.slice(0, 3) }, 'en', base).metrics, []);
});

test('the image layout uses one photo and ignores a previous template’s extra upload', () => {
  assert.deepEqual(definition.fields.filter(field => field.format === 'image').map(field => field.id), ['image']);
  const upload = path => [{ url: path, alt: { en: 'Studio', ar: 'الاستوديو' } }];
  const config = { preset: [{ value: 'composition' }], image: upload('/main.webp'),
    secondary_image: upload('/small.webp'), title: 'Our story', metrics: [{ value: '0', label: 'Returns' }] };
  const complete = readStoryMetrics(config, 'ar', base);
  assert.equal(complete.layout, 'composition');
  assert.deepEqual(complete.image, { src: base + 'main.webp', alt: 'الاستوديو' });
  assert.equal('secondaryImage' in complete, false);
  assert.equal(readStoryMetrics(config, 'en', base).image.alt, 'Studio');
  for (const overrides of [{ preset: 'story' }, { preset: 'obsolete' }, { image: null }, { image: '#' }]) {
    const result = readStoryMetrics({ ...config, ...overrides }, 'en', base);
    assert.equal(result.layout, 'story');
    assert.equal(result.image, undefined);
  }
  const failed = readStoryMetrics(config, 'en', base, new Set([complete.image.src]));
  assert.equal(failed.layout, 'story');
  assert.equal(failed.image, undefined);
  assert.equal(failed.metrics[0].value, '0');
  const statsOnly = readStoryMetrics({ ...config, preset: 'metrics' }, 'en', base);
  assert.equal(statsOnly.layout, 'metrics');
  assert.equal(statsOnly.image, undefined);
});

test('saving and reopening a named template preserves the layout, uploaded image, and edited rows', async () => {
  const { name, fields } = definition;
  const dataKey = 'form-builder::data_' + name, schemaKey = 'form-builder::' + name;
  const submitted = { preset: [{ value: 'composition' }], image: { url: '/shop.webp', alt: { en: 'Shop' } },
    metrics: [{ 'metrics.value': '0', 'metrics.label': { en: 'Returns', ar: 'مرتجعات' } },
      { 'metrics.value': '12', 'metrics.suffix': '+', 'metrics.label': { en: 'Years', ar: 'أعوام' } }] };
  const records = new Map([[dataKey, JSON.stringify(submitted)]]);
  const storage = { getItem: key => records.get(key), setItem: (key, value) => records.set(key, value) };
  const editor = { localStorage: storage, fetch: async (_, init) => JSON.parse(init.body) };
  installTemplateSaveCompatibility(editor);
  const edited = fields.map(field => field.id === 'image' || field.id === 'metrics'
    ? { ...field, value: submitted[field.id] } : field);
  const saved = await editor.fetch('/__salla_demo/templates', { method: 'POST',
    body: JSON.stringify({ components: [{ name, fields: edited }] }) });
  const snapshot = saved.components[0].fields;
  storage.setItem(schemaKey, JSON.stringify(snapshot));
  storage.setItem(dataKey, JSON.stringify(Object.fromEntries(snapshot.map(field => [field.id, field.value]))));
  restoreEditorFields(name, fields, storage);
  const reopened = JSON.parse(storage.getItem(dataKey));
  assert.equal(reopened.preset, 'composition');
  assert.deepEqual(reopened.metrics, submitted.metrics);
  const result = readStoryMetrics(reopened, 'ar', base);
  assert.equal(result.image.src, base + 'shop.webp');
  assert.deepEqual(result.metrics.map(row => [row.value, row.suffix, row.label]), [['0', '', 'مرتجعات'], ['12', '+', 'أعوام']]);
});

test('count-up recognizes plain localized decimals and leaves formatted claims static', async () => {
  const { numericMetric } = await server.ssrLoadModule('/src/components/rihanna-story-metrics/count-up.ts');
  assert.deepEqual(numericMetric('12'), { value: 12, decimals: 0 });
  assert.deepEqual(numericMetric('٧٥٫٥٠'), { value: 75.5, decimals: 2 });
  assert.deepEqual(numericMetric('۱۲٫۵'), { value: 12.5, decimals: 1 });
  for (const formatted of ['0', '٠', '—', '1,200', '١٬٢٠٠', '10–20', '25%', '1e3']) {
    assert.equal(numericMetric(formatted), undefined, formatted);
  }
});
