import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createServer } from 'vite';

test('all editable text fields and initial collection rows start empty in both languages', async () => {
  const manifest = JSON.parse(await readFile(new URL('../twilight-bundle.json', import.meta.url)));
  for (const { name, fields } of manifest.components) {
    function check(field, value) {
      if (field.type !== 'string' || !['text', 'textarea'].includes(field.format)) return;
      const entries = value && typeof value === 'object' ? Object.values(value) : [value];
      for (const text of entries) assert.ok(text == null || text === '', name + '.' + field.id);
    }
    for (const field of fields) {
      check(field, field.value);
      if (field.type !== 'collection') continue;
      for (const child of field.fields) {
        check(child, child.value);
        for (const row of field.value ?? []) {
          check(child, row[child.id]);
          check(child, row[child.id.split('.').at(-1)]);
        }
      }
    }
  }
});

test('clearing a translation in an older preview keeps the other language and the saved data intact', async t => {
  const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, hmr: false, watch: null } });
  t.after(() => server.close());
  const { readProcessSteps } = await server.ssrLoadModule('/src/components/rihanna-process-steps/settings.ts');
  const saved = {
    title: { ar: '', en: 'Steps' },
    steps: [{ 'steps.title': { ar: 'خطوة', en: 'Step' }, 'steps.description': { ar: ' ', en: 'Details' } }],
  };
  const flattened = { title: 'Steps', steps: [{ title: 'خطوة', description: 'Details' }] };
  const storage = { getItem: key => key === 'form-builder::data_rihanna-process-steps' ? JSON.stringify(saved) : null };
  const original = ['document', 'localStorage'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  t.after(() => {
    for (const [key, descriptor] of original) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  globalThis.document = { documentElement: { hasAttribute: name => name === 'data-rihanna-language-preview' } };
  for (const config of [saved, flattened]) {
    const result = readProcessSteps(config, 'ar', 'https://store.example/');
    assert.equal(result.title, '');
    assert.deepEqual(result.steps, [{ title: 'خطوة', description: '' }]);
  }
  assert.equal(readProcessSteps(saved, 'en', 'https://store.example/').steps[0].description, 'Details');
  assert.equal(flattened.title, 'Steps');
  assert.equal(flattened.steps[0].description, 'Details');
});
