import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

let server, readQuestions, definition;
before(async () => {
  const manifest = JSON.parse(await readFile(new URL('../twilight-bundle.json', import.meta.url)));
  definition = manifest.components.find(component => component.name === 'rihanna-faq');
  server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, hmr: false, watch: null } });
  ({ readQuestions } = await server.ssrLoadModule('/src/components/rihanna-faq/questions.ts'));
});
after(() => server?.close());

test('FAQ descriptions start empty and respect the current language when cleared', async () => {
  const field = definition.fields.find(item => item.id === 'description');
  assert.equal(field.required, false);
  assert.equal(field.value, null);
  const { optionalText } = await server.ssrLoadModule('/src/shared/settings.ts');
  const description = (value, lang) => optionalText(value, lang, definition.name, field.id);
  const previous = { ar: '', en: 'Find answers to help you choose.' };
  assert.equal(description(previous, 'ar'), '');
  assert.equal(description(previous, 'en'), previous.en);
  assert.equal(description({ ar: 'نص', en: '  ' }, 'en'), '');
  assert.equal(description({ en: 'Details' }, 'ar'), '');
  assert.equal(description({ ar: ' نص ' }, 'ar'), 'نص');
  assert.equal(description(' Details ', 'en'), 'Details');
  for (const empty of [null, undefined, '  ']) assert.equal(description(empty, 'ar'), '');
});

test('saved template rows and flattened editor rows resolve to ordered, complete pairs', () => {
  const rows = [
    { 'questions.question': { ar: ' سؤال ', en: ' Question ' }, 'questions.answer': { ar: ' جواب ', en: ' Answer ' } },
    null, { question: 'Missing answer' }, { question: { ar: 5 }, answer: 'Broken' },
    { question: 'Second', answer: { ar: ' ثانية ' } },
  ];
  assert.deepEqual(readQuestions(rows, 'en'), [
    { question: 'Question', answer: 'Answer' }, { question: 'Second', answer: 'ثانية' },
  ]);
  assert.deepEqual(readQuestions(rows, 'ar')[0], { question: 'سؤال', answer: 'جواب' });
  assert.deepEqual(readQuestions({}, 'ar'), []);
  assert.deepEqual(readQuestions([{ question: '  ', answer: 'a' }], 'en'), []);
});

test('nested template rows and fields cleared in the editor use the saved question and answer', () => {
  const pair = { question: { ar: 'متى يصل؟', en: 'When will it arrive?' }, answer: { ar: 'راجع طلبك.', en: 'Check your order.' } };
  for (const rows of [[{ questions: pair }], { questions: [{ questions: [pair] }] }]) {
    assert.deepEqual(readQuestions(rows, 'en'), [{ question: pair.question.en, answer: pair.answer.en }]);
    assert.deepEqual(readQuestions(rows, 'ar'), [{ question: pair.question.ar, answer: pair.answer.ar }]);
  }
  for (const key of ['questions.question', 'questions.answer']) {
    assert.deepEqual(readQuestions([{ ...pair, [key]: '' }], 'en'), []);
  }
});

test('the renderer caps complete rows at twelve without manufacturing missing answers', () => {
  const row = n => ({ question: String(n), answer: String(n) });
  const rows = [null, ...Array.from({ length: 15 }, (_, i) => row(i))];
  assert.deepEqual(readQuestions(rows, 'ar'), rows.slice(1, 13));
});

test('a named FAQ template preserves both translations, its layout and explicit false across reopening', async () => {
  const { installTemplateSaveCompatibility } = await import('../preview/template-save.js');
  const { restoreEditorFields } = await import('../preview/editor-fields.js');
  const { fields, name } = definition;
  const rows = [{ 'questions.question': { ar: 'كيف أتواصل؟', en: 'How can I get in touch?' },
    'questions.answer': { ar: 'عبر صفحة التواصل.', en: 'Use the contact page.' } }];
  const values = { questions: rows, section_heading_color: '#374d41', section_question_color: '#743a65',
    section_text_color: '#64304b', section_light_background: '#f1eee8',
    description: { ar: '', en: '' } };
  const configured = fields.map(field => {
    if (field.id === 'open_first') return { ...field, selected: false };
    if (field.id === 'section_color_mode') return { ...field, selected: field.options.filter(option => option.value === 'custom') };
    if (field.id === 'preset') return { ...field, selected: field.options.filter(option => option.value === 'columns') };
    if (field.id in values) return { ...field, value: values[field.id] };
    return field;
  });
  // Earlier FAQ templates can still contain the retired background and appearance fields.
  configured.push({ id: 'section_background_mode', format: 'dropdown-list', value: 'gradient' });
  configured.push({ id: 'surface', format: 'dropdown-list', value: 'solid' });
  const cache = new Map();
  const storage = { getItem: key => cache.get(key), setItem: (key, value) => cache.set(key, value) };
  const editor = { localStorage: storage, fetch: async (_url, init) => JSON.parse(init.body) };
  installTemplateSaveCompatibility(editor);
  const template = await editor.fetch('/__salla_demo/templates', {
    method: 'POST', body: JSON.stringify({ components: [{ name, fields: configured }] }),
  });
  const savedFields = template.components[0].fields;
  const restoredValues = Object.fromEntries(savedFields.map(field => [field.id, field.value]));
  storage.setItem('form-builder::' + name, JSON.stringify(savedFields));
  storage.setItem('form-builder::data_' + name, JSON.stringify(restoredValues));
  restoreEditorFields(name, fields, storage);
  const reopened = JSON.parse(storage.getItem('form-builder::data_' + name));
  assert.deepEqual(reopened.questions, rows);
  assert.deepEqual(reopened.description, values.description);
  assert.equal(reopened.open_first, false);
  assert.equal(reopened.preset, 'columns');
  assert.equal(reopened.section_color_mode, 'custom');
  assert.equal(reopened.section_heading_color, '#374d41');
  assert.equal(reopened.section_question_color, '#743a65');
  assert.equal(reopened.section_text_color, '#64304b');
  assert.equal(reopened.section_light_background, '#f1eee8');
  assert.ok(!('section_background_mode' in reopened));
  assert.ok(!('surface' in reopened));
  const schema = JSON.parse(storage.getItem('form-builder::' + name));
  assert.ok(!schema.some(field => ['section_background_mode', 'surface'].includes(field.id)));
});
