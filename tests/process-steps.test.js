import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';
import { installTemplateSaveCompatibility } from '../preview/template-save.js';

const base = 'https://merchant.example/';
let definition, readProcessSteps, server;

before(async () => {
  const manifest = JSON.parse(await readFile(new URL('../twilight-bundle.json', import.meta.url)));
  definition = manifest.components.find(component => component.name === 'rihanna-process-steps');
  server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, hmr: false, watch: null } });
  ({ readProcessSteps } = await server.ssrLoadModule('/src/components/rihanna-process-steps/settings.ts'));
});
after(() => server?.close());

test('new instances offer two layouts and three editable bilingual steps', () => {
  const field = id => definition.fields.find(item => item.id === id);
  const collection = field('steps');
  assert.equal(collection.minLength, 3);
  assert.equal(collection.maxLength, 6);
  assert.equal(definition.title, 'خطوات');
  assert.equal(field('preset').value, 'sequence');
  assert.deepEqual(field('preset').options.map(option => option.value), ['sequence', 'image']);
  const defaults = Object.fromEntries(definition.fields.map(item => [item.id, item.value]));
  const ar = readProcessSteps(defaults, 'ar', base);
  const en = readProcessSteps(defaults, 'en', base);
  assert.equal(ar.title, 'خطوات');
  assert.equal(en.title, 'Steps');
  assert.equal(ar.image, undefined);
  assert.equal(ar.steps.length, 3);
  assert.equal(en.steps.length, 3);
  for (const [index, row] of ar.steps.entries()) {
    assert.match(row.title, /\p{Script=Arabic}/u);
    assert.match(en.steps[index].title, /[a-z]/i);
  }
});

test('only titled rows count toward the first six steps in merchant order', () => {
  const rows = [
    { title: { ar: 'تأكيد', en: 'Confirm' } },
    null,
    { 'steps.title': { en: '  Select  ' }, 'steps.description': { ar: 'اختر منتجك' } },
    { title: '  ', description: 'An untitled description' },
    { steps: [{ title: 'Receive', description: { en: 'Track delivery' } }] },
    { title: 'Fourth' }, { title: 'Fifth' }, { title: 'Sixth' }, { title: 'Seventh' },
  ];
  const result = readProcessSteps({ steps: { steps: rows } }, 'en', base);
  assert.deepEqual(result.steps, [
    { title: 'Confirm', description: '' }, { title: 'Select', description: 'اختر منتجك' },
    { title: 'Receive', description: 'Track delivery' }, { title: 'Fourth', description: '' },
    { title: 'Fifth', description: '' }, { title: 'Sixth', description: '' },
  ]);
  assert.deepEqual(readProcessSteps({ steps: [rows[0]] }, 'ar', base).steps,
    [{ title: 'تأكيد', description: '' }]);
  assert.deepEqual(readProcessSteps({ steps: [null, rows[3]] }, 'en', base).steps, []);
});

test('image choice uses native upload alt text and falls back cleanly to connected steps', () => {
  const upload = [{ url: '/uploads/guide.webp', alt: { ar: 'صورة توضيحية', en: 'Order guide' } }];
  const data = { preset: [{ value: 'image' }], image: upload, steps: [{ title: 'Choose' }] };
  const expected = { src: base + 'uploads/guide.webp', alt: 'Order guide' };
  assert.deepEqual(readProcessSteps(data, 'en', base).image, expected);
  for (const overrides of [{ preset: 'sequence' }, { preset: 'unrecognized' }, { image: '#' }, { image: null }]) {
    assert.equal(readProcessSteps({ ...data, ...overrides }, 'en', base).image, undefined);
  }
  const failed = readProcessSteps(data, 'en', base, new Set([expected.src]));
  assert.equal(failed.image, undefined);
  assert.deepEqual(failed.steps, [{ title: 'Choose', description: '' }]);
});

test('a saved template retains an image preset and edited rows in their submitted order', async () => {
  const rows = [{ 'steps.title': 'Select a time' }, { 'steps.title': 'Send the brief' }];
  const uploaded = { url: '/brief.webp', alt: { en: 'Design brief' } };
  const submitted = { preset: [{ value: 'image' }], steps: rows, image: uploaded };
  const fields = definition.fields.map(field => field.id === 'steps' || field.id === 'image'
    ? { ...field, value: submitted[field.id] } : field);
  const editor = { localStorage: { getItem: () => JSON.stringify(submitted) }, fetch: async (_, init) => JSON.parse(init.body) };
  installTemplateSaveCompatibility(editor);
  const saved = await editor.fetch('/__salla_demo/templates', { method: 'POST',
    body: JSON.stringify({ components: [{ name: definition.name, fields }] }) });
  const values = Object.fromEntries(saved.components[0].fields.map(field => [field.id, field.value]));
  assert.equal(values.preset, 'image');
  const reopened = readProcessSteps(values, 'en', base);
  assert.deepEqual(reopened.steps.map(row => row.title), ['Select a time', 'Send the brief']);
  assert.deepEqual(reopened.image, { src: base + 'brief.webp', alt: 'Design brief' });
});
