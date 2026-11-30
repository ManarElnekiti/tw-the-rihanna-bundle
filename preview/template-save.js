// The 0.1.64 editor saves the chosen option in "selected", but reconstructs
// component config from "value" when it opens a named template.
function synchronizeSelection(field) {
  if (field.format === 'switch' && typeof field.selected === 'boolean') {
    return { ...field, value: field.selected };
  }

  if (field.format !== 'dropdown-list' || field.source !== 'Manual' || field.multichoice
      || !Array.isArray(field.selected) || field.selected.length !== 1) return field;
  const choice = field.selected[0];
  const value = typeof choice === 'string' ? choice : choice?.value;
  return field.options?.some(option => option.value === value) ? { ...field, value } : field;
}

export function installTemplateSaveCompatibility(editor) {
  const originalFetch = editor.fetch.bind(editor);
  editor.fetch = (resource, init) => {
    // Only the SDK's local Create/Update Template endpoint uses this conversion.
    if (resource !== '/__salla_demo/templates' || init?.method !== 'POST' || typeof init.body !== 'string') {
      return originalFetch(resource, init);
    }
    const template = JSON.parse(init.body);
    for (const component of template.components ?? []) {
      if (Array.isArray(component.fields)) component.fields = component.fields.map(synchronizeSelection);
    }
    return originalFetch(resource, { ...init, body: JSON.stringify(template) });
  };
}
