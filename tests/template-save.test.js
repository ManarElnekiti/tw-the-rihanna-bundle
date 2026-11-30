import test from 'node:test';
import assert from 'node:assert/strict';
import { installTemplateSaveCompatibility } from '../preview/template-save.js';

test('a named template reopens with the chosen colors, outline style and hidden switch', async () => {
  const editor = { fetch: async (url, init) => JSON.parse(init.body) };
  installTemplateSaveCompatibility(editor);
  const option = value => ({ label: value, value });
  const dropdown = (id, initial, chosen) => ({
    id, format: 'dropdown-list', source: 'Manual', options: [option(initial), option(chosen)],
    value: initial, selected: [option(chosen)],
  });
  const fields = [
    dropdown('page_color_mode', 'auto', 'custom'),
    dropdown('page_button_style', 'filled', 'outlined'),
    { id: 'page_button_color', format: 'color', value: '#8a214f' },
    { id: 'show_mode_toggle', format: 'switch', value: true, selected: false },
  ];
  const saved = await editor.fetch('/__salla_demo/templates', {
    method: 'POST', body: JSON.stringify({ components: [{ fields }] }),
  });
  // The Salla editor restores each field from its value when a template is selected.
  const restored = Object.fromEntries(saved.components[0].fields.map(f => [f.id, f.value]));
  assert.deepEqual(restored, {
    page_color_mode: 'custom', page_button_style: 'outlined', page_button_color: '#8a214f', show_mode_toggle: false,
  });
});

test('other editor requests pass through unchanged', async () => {
  const editor = { fetch: async (resource, init) => ({ resource, init }) };
  installTemplateSaveCompatibility(editor);
  const request = { method: 'POST', body: 'untouched' };
  assert.deepEqual(await editor.fetch('/__salla_demo/landing-template', request), {
    resource: '/__salla_demo/landing-template', init: request,
  });
});

test('an old URL and saved merchant content survive an updated editor schema', async () => {
  const { restoreEditorFields } = await import('../preview/editor-fields.js');
  const fields = [
    { id: 'group', type: 'static', value: 'Old title' },
    { id: 'action_url', type: 'string', format: 'url', value: 'https://example.com/offer' },
    { id: 'show_mode_toggle', value: false, selected: false, description: 'Removed hint' },
    { id: 'show_brand', value: false, selected: false },
    { id: 'logo', value: '/saved-logo.png', conditions: [{ id: 'show_brand', value: true }] },
    { id: 'twilight-bundles-component-name', format: 'hidden', value: 'start' },
  ];
  const records = new Map([
    ['form-builder::start', JSON.stringify(fields)],
    ['form-builder::data_start', JSON.stringify({ action_url: 'https://example.com/offer', show_brand: false })],
  ]);
  const storage = { getItem: key => records.get(key), setItem: (key, value) => records.set(key, value) };
  const options = [{ label: 'Custom', value: 'custom' }, { label: 'Product', value: 'products' }];
  const definitions = [
    { id: 'group', type: 'static', value: 'New title' },
    { id: 'action_url', format: 'variable-list', sources: options, source: 'custom' },
    { id: 'show_mode_toggle', format: 'switch', value: true, selected: true },
    { id: 'show_language_switch', format: 'switch', value: true },
    { id: 'logo', format: 'image', value: null },
  ];
  restoreEditorFields('start', definitions, storage);
  const upgraded = JSON.parse(storage.getItem('form-builder::start'));
  assert.equal(upgraded[0].value, 'New title');
  assert.equal(upgraded[1].selected, 'https://example.com/offer');
  assert.equal(upgraded[2].selected, false);
  assert.equal(upgraded[2].description, undefined);
  assert.equal(upgraded[3].value, true);
  assert.deepEqual(upgraded[4], { id: 'logo', format: 'image', value: '/saved-logo.png' });
  assert.equal(upgraded[5].id, 'twilight-bundles-component-name');
  assert.ok(!upgraded.some(f => f.id === 'show_brand'));
  assert.ok(!('show_brand' in JSON.parse(storage.getItem('form-builder::data_start'))));

  const item = [{ label: 'Chosen product', value: 25 }];
  upgraded[1] = { ...upgraded[1], source: 'products', selected: item, value: item };
  storage.setItem('form-builder::start', JSON.stringify(upgraded));
  storage.setItem('form-builder::data_start', JSON.stringify({ action_url: item }));
  restoreEditorFields('start', definitions, storage);
  assert.deepEqual(JSON.parse(storage.getItem('form-builder::data_start')).action_url__type, [options[1]]);
  const cleared = { action_url: [], action_url__type: [options[1]] };
  storage.setItem('form-builder::data_start', JSON.stringify(cleared));
  restoreEditorFields('start', definitions, storage);
  assert.deepEqual(JSON.parse(storage.getItem('form-builder::start'))[1].selected, []);
});

test('a named product link stores its picker selection and a portable storefront destination', async () => {
  const item = [{ value: 41, label: 'Product' }];
  const root = 'https://example.com/ar/demo/';
  const editor = {
    fetch: async (_, init) => JSON.parse(init.body),
    localStorage: { getItem: () => JSON.stringify({ action_url: item, action_url__type: [{ value: 'products' }] }) },
    getComponentData: () => JSON.stringify({ action_url: root + 'redirect/products/41' }),
    Salla: { url: { get: () => root } },
    document: { createElement: () => ({ set innerHTML(text) { this.value = text; } }) },
  };
  installTemplateSaveCompatibility(editor);
  const template = await editor.fetch('/__salla_demo/templates', {
    method: 'POST', body: JSON.stringify({ components: [{ name: 'start', fields: [{ id: 'action_url', format: 'variable-list' }] }] }),
  });
  const field = template.components[0].fields[0];
  assert.equal(field.value, 'redirect/products/41');
  assert.equal(field.source, 'products');
  assert.deepEqual(field.selected, item);
});

test('section color selections and cleared choices survive a named template save', async () => {
  const editor = { fetch: async (_, init) => JSON.parse(init.body) };
  installTemplateSaveCompatibility(editor);
  const options = ['text', 'button', 'background'].map(value => ({ value, label: value }));
  const field = { id: 'section_color_overrides', format: 'checkbox-list', source: 'Manual',
    multichoice: true, options, value: ['text'] };
  for (const selected of [[options[1], options[2]], []]) {
    const result = await editor.fetch('/__salla_demo/templates', {
      method: 'POST', body: JSON.stringify({ components: [{ fields: [{ ...field, selected }] }] }),
    });
    assert.deepEqual(result.components[0].fields[0].value, selected.map(option => option.value));
    assert.deepEqual(result.components[0].fields[0].selected, selected);
  }
});
