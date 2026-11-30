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
