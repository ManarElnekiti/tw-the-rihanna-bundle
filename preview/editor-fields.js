export function manualOption(field, selection) {
  if (field.source !== 'Manual' || field.multichoice ||
      (field.format !== 'dropdown-list' && field.format !== 'radio-list')) return;
  if (Array.isArray(selection) && selection.length !== 1) return;
  const item = Array.isArray(selection) ? selection[0] : selection;
  return field.options?.find(option => option.value === (item?.value ?? item));
}

// The SDK caches the entire form. Reapply the current definitions while retaining
// merchant input, including false switches, cleared links and translations.
export function restoreEditorFields(name, definitions, storage) {
  const schemaKey = 'form-builder::' + name;
  const dataKey = 'form-builder::data_' + name;
  const cached = storage.getItem(schemaKey);
  if (!cached) return;
  const saved = JSON.parse(cached);
  if (!Array.isArray(saved)) return;
  const byId = new Map(saved.map(field => [field.id, field]));
  const original = storage.getItem(dataKey);
  const data = JSON.parse(original || '{}');
  const fields = definitions.map(definition => {
    const old = byId.get(definition.id);
    if (definition.type === 'static' || !old) return definition;
    const id = definition.id;
    if (definition.format === 'variable-list') {
      const typeKey = id + '__type';
      const type = data[typeKey];
      const source = (Array.isArray(type) ? type[0]?.value : type) ?? old.source ?? 'custom';
      const option = definition.sources.find(item => item.value === source);
      if (!option) return definition;
      const value = type != null ? data[id] : old.selected ?? old.value ?? (source === 'custom' ? '' : []);
      data[typeKey] = [option];
      data[id] = value;
      return { ...definition, source, selected: value, value };
    }
    const field = { ...definition };
    if ('value' in old) field.value = old.value;
    if ('selected' in old) field.selected = old.selected;
    // Saved pickers carry a copy of the old label and option key.
    const submitted = data[id];
    const option = manualOption(definition, Array.isArray(submitted) ? submitted : old.selected ?? submitted ?? old.value);
    if (option) {
      field.selected = [option];
      if (Array.isArray(submitted)) data[id] = field.selected;
    }
    return field;
  });
  const ids = new Set(definitions.map(field => field.id));
  // Preserve the SDK's own hidden identity field.
  for (const field of saved) {
    if (ids.has(field.id)) continue;
    if (field.id === 'twilight-bundles-component-name') fields.push(field);
    else {
      delete data[field.id];
      delete data[field.id + '__type'];
    }
  }
  const schema = JSON.stringify(fields);
  if (schema !== cached) storage.setItem(schemaKey, schema);
  const values = JSON.stringify(data);
  if (original && values !== original) storage.setItem(dataKey, values);
}

export function refreshEditorFields(editor) {
  for (const [name, component] of Object.entries(editor.customComponentsRaw ?? {})) {
    restoreEditorFields(name, component.fields, editor.localStorage);
  }
}
