export function manualOption(field, selection) {
  if (field.source !== 'Manual' || field.multichoice ||
      (field.format !== 'dropdown-list' && field.format !== 'radio-list')) return;
  if (Array.isArray(selection) && selection.length !== 1) return;
  const item = Array.isArray(selection) ? selection[0] : selection;
  return field.options?.find(option => option.value === (item?.value ?? item));
}

// The native form submits each row's link source as a selection, but reads a
// source ID when it mounts. Keep the destination (including its label) on that row.
export function collectionForEditor(field, submitted) {
  const links = field.fields?.filter(child => child.format === 'variable-list');
  const rows = Array.isArray(submitted) ? submitted : field.value;
  if (!links?.length || !Array.isArray(rows)) return field;
  return { ...field, value: rows.map(row => {
    const values = { ...row };
    for (const link of links) {
      const key = link.id + '__type';
      if (!(key in values)) continue;
      const choice = Array.isArray(values[key]) ? values[key][0] : values[key];
      const source = choice?.value ?? choice;
      values[key] = link.sources.some(option => option.value === source) ? source : link.source;
    }
    return values;
  }) };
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
    const submitted = data[id];
    if (field.type === 'collection') return collectionForEditor(field, submitted);
    // Saved pickers carry a copy of the old label and option key.
    const option = manualOption(definition, submitted ?? old.selected ?? old.value);
    if (option) {
      field.value = option.value;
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

// The SDK embeds a startup snapshot in its HTML. A running editor must use the
// current bundle fields for both the drawer and Salla's schema-injector request.
export function updateEditorDefinitions(editor, components) {
  const changed = new Set();
  for (const { name, fields } of components) {
    const current = editor.customComponentsRaw?.[name];
    if (!current || !Array.isArray(fields)) continue;
    const identity = current.fields?.find(field => field.id === 'twilight-bundles-component-name');
    const definitions = identity && !fields.some(field => field.id === identity.id) ? [...fields, identity] : fields;
    const serialized = JSON.stringify(definitions);
    if (editor.customComponentsSchema[name] === serialized) continue;
    editor.customComponentsSchema[name] = serialized;
    current.fields = definitions;
    changed.add(name);
  }
  return changed;
}
