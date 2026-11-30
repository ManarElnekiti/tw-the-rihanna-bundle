import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

let server, designTokens, pageDesign;
before(async () => {
  server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null },
  });
  ({ designTokens, pageDesign } = await server.ssrLoadModule('/src/shared/page-design.ts'));
});
after(() => server?.close());

const campaign = {
  page_color_mode: 'custom', page_button_color: '#823556',
  custom_light_background: true, page_light_background: '#fff0ea',
};

function documentWith(slug) {
  return {
    defaultView: {
      Salla: { config: { get: key => key === 'page.slug' ? slug : undefined } },
      getComputedStyle: () => ({ getPropertyValue: key => key === '--color-primary' ? '#125544' : '' }),
    },
    getElementById: () => null,
    querySelector: () => null,
  };
}

test('a store embed keeps opening settings local and cannot paint the host document', () => {
  for (const slug of ['index', 'product.single', undefined]) {
    const doc = documentWith(slug);
    const start = { ownerDocument: doc }, end = { ownerDocument: doc };
    const page = pageDesign(doc);
    page.providers.set(start, campaign);
    assert.equal(page.settingsFor(start), campaign);
    assert.equal(page.settingsFor(end), undefined);
    assert.equal(designTokens(end, false, page.settingsFor(end))['--rb-button'], '#125544');
    // This host has no createElement or head. Any attempt to install canvas CSS fails.
    page.syncCanvas(doc, false);
  }
});

test('each color inherits independently and light background choices yield to dark mode', () => {
  const doc = documentWith('landing-page');
  const host = { ownerDocument: doc }, page = pageDesign(doc);
  page.providers.set({ ownerDocument: doc }, campaign);
  const settings = page.settingsFor(host);
  assert.equal(settings, campaign);
  const local = {
    section_color_overrides: [{ value: 'background' }],
    section_button_color: '#773311', section_light_background: '#e4eeee',
  };
  const palette = (dark = false) => designTokens(host, dark, settings, local);
  assert.equal(palette()['--rb-surface'], '#e4eeee');
  assert.equal(palette()['--rb-button'], campaign.page_button_color);
  local.section_color_overrides = ['button', 'background'];
  assert.equal(palette()['--rb-button'], '#773311');
  assert.equal(palette(true)['--rb-surface'], '#23242a');
  local.section_color_overrides.push('text');
  local.section_text_color = '#000000';
  assert.equal(palette()['--rb-copy'], '#000000');
  assert.notEqual(palette(true)['--rb-copy'], '#000000');
  local.section_button_color = 'invalid';
  assert.equal(palette()['--rb-button'], campaign.page_button_color);
  local.section_color_overrides = [];
  assert.equal(palette()['--rb-surface'], campaign.page_light_background);
  assert.equal(designTokens(host, false)['--rb-button'], '#125544');
  doc.defaultView.getComputedStyle = () => ({ getPropertyValue: () => '' });
  assert.equal(designTokens(host, false)['--rb-button'], '#322b38');
});
