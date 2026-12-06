import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';
import { restoreEditorFields } from '../preview/editor-fields.js';
import { installTemplateSaveCompatibility } from '../preview/template-save.js';

let definition, readCollectionPoints, server;

before(async () => {
  const manifest = JSON.parse(await readFile(new URL('../twilight-bundle.json', import.meta.url)));
  definition = manifest.components.find(component => component.name === 'rihanna-collection-hotspots');
  server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, hmr: false, watch: null } });
  ({ readCollectionPoints } = await server.ssrLoadModule('/src/components/rihanna-collection-hotspots/settings.ts'));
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
  for (const key of ['title', 'description']) assert.equal(child(key).multilanguage, true);
  for (const lang of ['ar', 'en']) {
    const sample = readCollectionPoints(points.value, lang);
    assert.equal(sample.length, 3);
    for (const point of sample) {
      assert.match(point.title, lang === 'ar' ? /\p{Script=Arabic}/u : /[a-z]/i);
      assert.ok(point.description);
    }
    assert.equal(new Set(sample.map(({ x, y }) => x + ',' + y)).size, 3);
  }
});

test('the renderer reads live, saved and nested rows without mirroring physical positions in Arabic', () => {
  const rows = [
    { title: { ar: ' كريم ', en: ' Cream ' }, description: { ar: 'ترطيب', en: 'Hydration' }, x: 0, y: '100' },
    { 'points.title': { en: 'Serum' }, 'points.description': 'Rose', 'points.x': '63', 'points.y': '0' },
    { points: [{ title: 'Roller', description: 'Quartz', x: 100, y: 25 }] },
  ];
  const positions = [[0, 100], [63, 0], [100, 25]];
  const en = readCollectionPoints(rows, 'en');
  assert.deepEqual(en.map(({ title, description }) => [title, description]), [
    ['Cream', 'Hydration'], ['Serum', 'Rose'], ['Roller', 'Quartz'],
  ]);
  assert.deepEqual(en.map(({ x, y }) => [x, y]), positions);
  const ar = readCollectionPoints({ points: rows }, 'ar');
  assert.equal(ar[0].title, 'كريم');
  assert.equal(ar[0].description, 'ترطيب');
  assert.equal(ar[1].title, 'Serum');
  assert.deepEqual(ar.map(({ x, y }) => [x, y]), positions);
});

test('only publishable rows count toward the six-point limit and retain merchant order', () => {
  const row = n => ({ title: 'Item ' + n, description: 'Details ' + n, x: n, y: 100 - n });
  for (const value of [null, 42, 'invalid', {}, { points: 'invalid' }]) {
    assert.deepEqual(readCollectionPoints(value, 'en'), []);
  }
  const cleared = { ...row(0), 'points.title': '', 'points.description': '' };
  const rows = [null, cleared, row(1), {}, ...Array.from({ length: 7 }, (_, i) => row(i + 2))];
  assert.deepEqual(readCollectionPoints(rows, 'en').map(point => point.title),
    ['Item 1', 'Item 2', 'Item 3', 'Item 4', 'Item 5', 'Item 6']);
});

test('coordinates stay on the image and invalid input falls back to its center', () => {
  const defaults = { title: 'Cream', description: 'Moisturizer' };
  for (const [x, y, expected] of [
    [-20, '130', [0, 100]], [' 30 ', '75', [30, 75]],
    [null, '', [50, 50]], [' ', 'abc', [50, 50]], [Infinity, NaN, [50, 50]],
  ]) {
    const [point] = readCollectionPoints([{ ...defaults, x, y }], 'en');
    assert.deepEqual([point.x, point.y], expected);
  }
});

test('editing, saving and reopening a template preserves coordinates and both translations', async () => {
  const { name, fields } = definition;
  const points = [{ 'points.title': { ar: 'المقعد', en: 'Chair' },
    'points.description': { ar: 'خشب طبيعي', en: 'Natural wood' }, 'points.x': 0, 'points.y': 100 }];
  const image = { url: '/chair.webp', alt: { ar: 'المجموعة', en: 'Collection' } };
  const submitted = { image, points };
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
  assert.deepEqual(readCollectionPoints(reopened.points, 'ar'),
    [{ title: 'المقعد', description: 'خشب طبيعي', x: 0, y: 100 }]);
});
