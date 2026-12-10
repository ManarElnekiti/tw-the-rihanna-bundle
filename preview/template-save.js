import { collectionForEditor, manualOption, refreshEditorFields, updateEditorDefinitions } from './editor-fields.js';

// The 0.1.64 editor saves the chosen option in "selected", but reconstructs
// component config from "value" when it opens a named template.
function synchronizeSelection(field, submitted) {
  if (field.format === 'switch' && typeof field.selected === 'boolean') {
    return { ...field, value: field.selected };
  }
  if (field.format === 'dropdown-list' && field.source === 'products' && !field.multichoice && submitted !== undefined) {
    const value = submitted ?? [];
    return { ...field, value, selected: Array.isArray(value) ? value : field.selected };
  }

  const option = manualOption(field, submitted ?? field.selected ?? field.value);
  return option ? { ...field, value: option.value, selected: [option] } : field;
}

// Public previews read field.value; the merchant picker reopens from selected.
// Use the SDK's resolved destination and strip the demo store's URL prefix.
function renderedStorePaths(editor, name) {
  const escaped = editor.getComponentData?.(name);
  const root = editor.Salla?.url?.get('');
  if (!escaped || !root) return {};
  const decoder = editor.document.createElement('textarea');
  decoder.innerHTML = escaped;
  const data = JSON.parse(decoder.value);
  const prefix = root.replace(/\/?$/, '/');
  return Object.fromEntries(Object.entries(data)
    .filter(([, value]) => typeof value === 'string' && value.startsWith(prefix))
    .map(([id, value]) => [id, value.slice(prefix.length)]));
}

export async function installTemplateSaveCompatibility(editor) {
  let staleDrawer;
  if (import.meta.env?.DEV && editor.customComponentsSchema) {
    const applyManifest = ({ components }) => {
      const changed = updateEditorDefinitions(editor, components);
      const drawer = editor.document.getElementById('componentDrawer');
      if (changed.has(drawer?.currentComponent)) {
        // Keep an open form editable. The next open mounts the updated fields.
        if (drawer.classList.contains('active')) staleDrawer = drawer.currentComponent;
        else drawer.currentComponent = null;
      }
      return changed.size > 0;
    };
    const { default: manifest } = await import('../twilight-bundle.json');
    applyManifest(manifest);
    if (import.meta.hot) import.meta.hot.accept('../twilight-bundle.json', next => {
      if (next && applyManifest(next.default)) refreshEditorFields(editor);
    });
  }
  refreshEditorFields(editor);
  editor.customElements?.whenDefined('salla-demo-layout').then(() => {
    const drawer = editor.document.getElementById('componentDrawer');
    if (!drawer) return;
    editor.addEventListener('FormBuilder::form-builder-3::request-success', ({ detail }) => {
      const name = detail?.['twilight-bundles-component-name'];
      const fields = editor.customComponentsRaw?.[name]?.fields;
      if (fields?.some(field => field.format === 'radio-list')) staleDrawer = name;
    });
    new editor.MutationObserver(() => {
      if (drawer.classList.contains('active')) return;
      // The SDK has written both caches. Its mounted radio inputs lost their option keys during submission.
      refreshEditorFields(editor);
      if (staleDrawer && drawer.currentComponent === staleDrawer) drawer.currentComponent = null;
      staleDrawer = undefined;
    }).observe(drawer, { attributes: true, attributeFilter: ['class'] });
  });

  const originalFetch = editor.fetch.bind(editor);
  editor.fetch = (resource, init) => {
    if (editor.formBuilderMockUrl && resource === editor.formBuilderMockUrl + '/uploader' &&
        init?.method === 'POST' && init.body instanceof FormData) {
      const file = init.body.get('file');
      if (file instanceof Blob) return originalFetch('/__rihanna_preview/logo', {
        method: 'POST', headers: { 'x-rihanna-preview': 'logo' }, body: file,
      });
    }
    // Only the SDK's local Create/Update Template endpoint uses this conversion.
    if (resource !== '/__salla_demo/templates' || init?.method !== 'POST' || typeof init.body !== 'string') {
      return originalFetch(resource, init);
    }
    const template = JSON.parse(init.body);
    for (const component of template.components ?? []) {
      if (!Array.isArray(component.fields)) continue;
      const data = JSON.parse(editor.localStorage?.getItem('form-builder::data_' + component.name) || '{}');
      const paths = renderedStorePaths(editor, component.name);
      component.fields = component.fields.map(field => {
        if (field.type === 'collection') return collectionForEditor(field, data[field.id]);
        if (field.format === 'variable-list' && data[field.id + '__type']) {
          const type = data[field.id + '__type'];
          const source = Array.isArray(type) ? type[0]?.value : type;
          const raw = data[field.id];
          const value = source === 'custom' ? raw : paths[field.id] || null;
          return { ...field, source, selected: raw, value };
        }
        return synchronizeSelection(field, data[field.id]);
      });
    }
    return originalFetch(resource, { ...init, body: JSON.stringify(template) });
  };
}
