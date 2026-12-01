import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

let server, designTokens;
before(async () => {
  server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
  });
  ({ designTokens } = await server.ssrLoadModule('/src/shared/section-design.ts'));
});
after(() => server?.close());

function hostWith(colors = {}) {
  return { ownerDocument: { defaultView: {
    getComputedStyle: () => ({ getPropertyValue: key => colors[key] ?? '' }),
  } } };
}

test('missing or automatic mode follows the store even with previously saved colors', () => {
  const host = hostWith({ '--color-primary': '#226655' });
  const saved = { section_button_color: '#662244', section_light_background: '#f3eed9' };
  for (const mode of [undefined, 'auto', [{ value: 'auto' }]]) {
    const palette = designTokens(host, false, { ...saved, section_color_mode: mode });
    assert.equal(palette['--rb-button'], '#226655');
    assert.equal(palette['--rb-surface'], '#ffffff');
  }
  assert.equal(designTokens(hostWith(), false)['--rb-button'], '#322b38');
});

test('custom colors are scoped to the instance and readable in dark mode', () => {
  const host = hostWith({ '--color-primary': '#226655' });
  const settings = { section_color_mode: [{ value: 'custom' }], section_text_color: '#000000',
    section_button_color: '#662244', section_light_background: '#f3eed9' };
  const light = designTokens(host, false, settings);
  assert.equal(light['--rb-copy'], '#000000');
  assert.equal(light['--rb-button'], '#662244');
  assert.equal(light['--rb-surface'], '#f3eed9');
  const dark = designTokens(host, true, settings);
  assert.equal(dark['--rb-surface'], '#23242a');
  assert.notEqual(dark['--rb-copy'], '#000000');
  assert.equal(designTokens(host, false)['--rb-button'], '#226655');
  assert.equal(designTokens(host, false, { ...settings, section_button_color: 'invalid' })['--rb-button'], '#226655');
});
