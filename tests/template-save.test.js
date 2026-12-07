import test from 'node:test';
import assert from 'node:assert/strict';
import { installTemplateSaveCompatibility } from '../preview/template-save.js';

test('a named template reopens with the chosen colors, outline style and hidden switch', async () => {
  const editor = { fetch: async (url, init) => JSON.parse(init.body) };
  await installTemplateSaveCompatibility(editor);
  const option = value => ({ label: value, value });
  const dropdown = (id, initial, chosen) => ({
    id, format: 'dropdown-list', source: 'Manual', options: [option(initial), option(chosen)],
    value: initial, selected: [option(chosen)],
  });
  const fields = [
    dropdown('section_color_mode', 'auto', 'custom'),
    dropdown('section_button_style', 'filled', 'outlined'),
    { id: 'section_button_color', format: 'color', value: '#8a214f' },
    { id: 'show_mode_toggle', format: 'switch', value: true, selected: false },
  ];
  const saved = await editor.fetch('/__salla_demo/templates', {
    method: 'POST', body: JSON.stringify({ components: [{ fields }] }),
  });
  // The Salla editor restores each field from its value when a template is selected.
  const restored = Object.fromEntries(saved.components[0].fields.map(f => [f.id, f.value]));
  assert.deepEqual(restored, {
    section_color_mode: 'custom', section_button_style: 'outlined', section_button_color: '#8a214f', show_mode_toggle: false,
  });
});

test('other editor requests pass through unchanged', async () => {
  const editor = { fetch: async (resource, init) => ({ resource, init }) };
  await installTemplateSaveCompatibility(editor);
  const request = { method: 'POST', body: 'untouched' };
  assert.deepEqual(await editor.fetch('/__salla_demo/landing-template', request), {
    resource: '/__salla_demo/landing-template', init: request,
  });
});

test('an open editor upgrades a saved hotspot collection to the current product chooser', async () => {
  const { readFile } = await import('node:fs/promises');
  const { refreshEditorFields, updateEditorDefinitions } = await import('../preview/editor-fields.js');
  const manifest = JSON.parse(await readFile(new URL('../twilight-bundle.json', import.meta.url)));
  const current = manifest.components.find(component => component.name === 'rihanna-collection-hotspots');
  const { name } = current;
  const identity = { type: 'string', format: 'hidden', id: 'twilight-bundles-component-name', value: name };
  const rows = [{ 'points.title': { ar: 'السيروم', en: 'Serum' }, 'points.x': 0, 'points.y': 87 }];
  const oldPoints = { id: 'points', type: 'collection', fields: [
    { id: 'points.title', type: 'string' }, { id: 'points.x', type: 'number' }, { id: 'points.y', type: 'number' },
  ], value: [] };
  const startup = [oldPoints, identity];
  const key = 'form-builder::' + name, dataKey = 'form-builder::data_' + name;
  const saved = { points: rows, [identity.id]: name };
  const records = new Map([
    [key, JSON.stringify([{ ...oldPoints, value: rows }, identity])], [dataKey, JSON.stringify(saved)],
  ]);
  const editor = {
    customComponentsSchema: { [name]: JSON.stringify(startup) }, customComponentsRaw: { [name]: { fields: startup } },
    localStorage: { getItem: id => records.get(id), setItem: (id, value) => records.set(id, value) },
  };
  assert.deepEqual([...updateEditorDefinitions(editor, [current])], [name]);
  refreshEditorFields(editor);
  const cached = JSON.parse(records.get(key));
  const collection = fields => fields.find(field => field.id === 'points');
  const picker = collection(current.fields).fields.find(field => field.id === 'points.product');
  assert.ok(picker);
  for (const fields of [editor.customComponentsRaw[name].fields, JSON.parse(editor.customComponentsSchema[name]), cached]) {
    assert.deepEqual(collection(fields).fields.find(field => field.id === picker.id), picker);
    assert.deepEqual(fields.filter(field => field.id === identity.id), [identity]);
  }
  assert.deepEqual(collection(cached).value, rows);
  assert.deepEqual(JSON.parse(records.get(dataKey)), saved);
  // Updating only template content can reload the manifest with identical field definitions.
  assert.equal(updateEditorDefinitions(editor, [structuredClone(current)]).size, 0);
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
  await installTemplateSaveCompatibility(editor);
  const template = await editor.fetch('/__salla_demo/templates', {
    method: 'POST', body: JSON.stringify({ components: [{ name: 'start', fields: [{ id: 'action_url', format: 'variable-list' }] }] }),
  });
  const field = template.components[0].fields[0];
  assert.equal(field.value, 'redirect/products/41');
  assert.equal(field.source, 'products');
  assert.deepEqual(field.selected, item);
});

test('closing links retain independent destinations and bilingual labels across a template save and reopen', async () => {
  const { readFile } = await import('node:fs/promises');
  const { restoreEditorFields } = await import('../preview/editor-fields.js');
  const manifest = JSON.parse(await readFile(new URL('../twilight-bundle.json', import.meta.url)));
  const { name, fields } = manifest.components.find(c => c.name === 'rihanna-page-end');
  const key = 'form-builder::' + name, dataKey = 'form-builder::data_' + name;
  const data = { links_count: 2, link_1_label: { ar: 'الشحن', en: 'Shipping' }, link_1_url: [{ value: 42, label: 'Delivery' }],
    link_1_url__type: [{ value: 'pages' }], link_2_label: { ar: 'المساعدة', en: 'Help' }, link_2_url: 'https://example.org/help',
    link_2_url__type: [{ value: 'custom' }] };
  const root = 'https://example.com/ar/store/';
  const records = new Map([[dataKey, JSON.stringify(data)]]);
  const storage = { getItem: id => records.get(id), setItem: (id, value) => records.set(id, value) };
  const editor = { localStorage: storage, fetch: async (_, init) => JSON.parse(init.body),
    getComponentData: () => JSON.stringify({ link_1_url: root + 'redirect/pages/42', link_2_url: data.link_2_url }),
    Salla: { url: { get: () => root } }, document: { createElement: () => ({ set innerHTML(value) { this.value = value; } }) } };
  await installTemplateSaveCompatibility(editor);
  const configured = fields.map(field => ({ ...field, value: data[field.id] ?? field.value }));
  const template = await editor.fetch('/__salla_demo/templates', { method: 'POST',
    body: JSON.stringify({ components: [{ name, fields: configured }] }) });
  const saved = template.components[0].fields;
  const values = Object.fromEntries(saved.map(field => [field.id, field.value]));
  assert.equal(values.link_1_url, 'redirect/pages/42');
  assert.equal(values.link_2_url, data.link_2_url);
  storage.setItem(key, JSON.stringify(saved));
  storage.setItem(dataKey, JSON.stringify(values));
  restoreEditorFields(name, fields, storage);
  const reopened = JSON.parse(storage.getItem(dataKey));
  assert.equal(reopened.links_count, 2);
  assert.deepEqual(reopened.link_1_label, data.link_1_label);
  assert.deepEqual(reopened.link_1_url, data.link_1_url);
  assert.equal(reopened.link_1_url__type[0].value, 'pages');
  assert.equal(reopened.link_2_url__type[0].value, 'custom');
});
