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

test('panel borders follow the store or the first available custom heading, button or text color', () => {
  const store = hostWith({ '--color-primary': '#27664c' });
  const saved = { section_heading_color: '#80324d', section_button_color: '#314a88', section_text_color: '#776021' };
  for (const dark of [false, true]) {
    const border = settings => designTokens(store, dark, settings)['--rb-panel-border'];
    const custom = settings => border({ section_color_mode: [{ value: 'custom' }], ...settings });
    const storeBorder = border({});
    const headingBorder = custom({ section_heading_color: saved.section_heading_color });
    const buttonBorder = custom({ section_button_color: saved.section_button_color });
    const textBorder = custom({ section_text_color: saved.section_text_color });
    assert.equal(new Set([storeBorder, headingBorder, buttonBorder, textBorder]).size, 4);
    assert.equal(custom(saved), headingBorder);
    assert.equal(custom({ ...saved, section_heading_color: null }), buttonBorder);
    assert.equal(custom({ ...saved, section_heading_color: 'invalid', section_button_color: '' }), textBorder);
    assert.equal(custom({}), storeBorder);
    assert.equal(border({ ...saved, section_color_mode: 'auto' }), storeBorder);
    assert.equal(border(saved), storeBorder);
    assert.equal(headingBorder,
      designTokens(hostWith({ '--color-primary': saved.section_heading_color }), dark)['--rb-panel-border']);
  }
});

test('a border seed matching its surface receives the same contrast correction in either color mode', () => {
  for (const dark of [false, true]) {
    const surface = dark ? '#23242a' : '#ffffff';
    const host = hostWith({ '--color-primary': surface, '--color-background': surface });
    const storePalette = designTokens(host, dark);
    const adjusted = storePalette['--rb-accent'];
    assert.notEqual(adjusted, surface);
    const borderFor = color => designTokens(host, dark, {
      section_color_mode: 'custom', section_heading_color: color,
    })['--rb-panel-border'];
    assert.equal(borderFor(adjusted), storePalette['--rb-panel-border']);
    assert.equal(borderFor(surface), borderFor(adjusted));
  }
});

test('page frame borders retain the light store tint when the host switches its palette', () => {
  const colors = { '--color-primary': '#4a7043', '--color-background': '#fcf7e7' };
  const host = hostWith(colors);
  const before = designTokens(host, false, undefined, 'light');
  assert.equal(before['--rb-panel-border'], designTokens(host, false)['--rb-panel-border']);
  colors['--color-primary'] = '#ccaaee';
  colors['--color-background'] = '#202124';
  const after = designTokens(host, true, undefined, 'light');
  const adaptive = designTokens(host, true);
  assert.equal(after['--rb-panel-border'], before['--rb-panel-border']);
  assert.notEqual(after['--rb-panel-border'], adaptive['--rb-panel-border']);
  assert.equal(after['--rb-surface'], adaptive['--rb-surface']);
  assert.equal(after['--rb-outline'], adaptive['--rb-outline']);
});

test('a page frame mounted in dark mode uses live custom settings and light defaults', () => {
  const host = hostWith();
  for (const settings of [
    undefined,
    { section_color_mode: 'custom', section_button_color: '#ad3970', section_light_background: '#e9e6cf' },
    { section_color_mode: 'custom', section_button_color: '#3178a4', section_light_background: '#d7e6ef' },
  ]) {
    assert.equal(designTokens(host, true, settings, 'light')['--rb-panel-border'],
      designTokens(hostWith(), false, settings)['--rb-panel-border']);
  }
  const darkStore = hostWith({ '--color-background': '#23242a', '--color-primary': '#983560' });
  const lightStore = hostWith({ '--color-primary': '#983560' });
  assert.equal(designTokens(darkStore, true, {}, 'light')['--rb-panel-border'],
    designTokens(lightStore, false)['--rb-panel-border']);
});

test('saved charcoal-gray copy becomes off-white in dark mode and restores on returning to light', () => {
  const host = hostWith();
  const settings = { section_color_mode: 'custom', section_text_color: '#585961', section_button_color: '#a14f36' };
  const light = designTokens(host, false, settings);
  const dark = designTokens(host, true, settings);
  assert.equal(light['--rb-copy'], '#585961');
  assert.equal(dark['--rb-copy'], '#dededf');
  assert.equal(dark['--rb-button'], light['--rb-button']);
  assert.deepEqual(designTokens(host, false, settings), light);
});

test('custom colors already bright enough for their role retain their hue in dark mode', () => {
  const host = hostWith();
  const settings = { section_color_mode: 'custom', section_heading_color: '#a5a5a5',
    section_question_color: '#aa5555', section_link_color: '#c9b8ff', section_icon_color: '#765133',
    section_text_color: '#fff0ee' };
  const dark = designTokens(host, true, settings);
  assert.equal(dark['--rb-copy'], settings.section_text_color);
  assert.equal(dark['--rb-link'], settings.section_link_color);
  assert.notEqual(dark['--rb-question'], settings.section_question_color);
  assert.notEqual(dark['--rb-icon'], settings.section_icon_color);
  assert.notEqual(dark['--rb-heading'], settings.section_heading_color);
});

test('the dark landing canvas follows navigation and the last visible section', async () => {
  const { DarkLandingCanvas } = await server.ssrLoadModule('/src/shared/landing-canvas.ts');
  const events = new Map();
  const style = { isConnected: false, remove() { this.isConnected = false; } };
  const canvas = new DarkLandingCanvas({
    defaultView: { Salla: { config: { get: () => 'landing-page' }, event: {
      on: (name, listener) => events.set(name, listener),
      off(name, listener) { assert.equal(events.get(name), listener); events.delete(name); },
    } } },
    createElement: () => style,
    head: { append(node) { node.isConnected = true; } },
  });
  const opening = {}, closing = {};
  canvas.setSection(opening, true);
  canvas.setSection(closing, true);
  assert.equal(style.isConnected, true);
  const navigate = events.get('page::view');
  navigate({ slug: 'product.single' });
  assert.equal(style.isConnected, false);
  navigate({ slug: 'landing-page' });
  canvas.setSection(opening, false);
  assert.equal(style.isConnected, true);
  canvas.setSection(closing, false);
  assert.equal(style.isConnected, false);
  assert.equal(events.size, 0);
});

test('store colors separate headings, neutral copy, links and icons in each appearance', () => {
  const store = hostWith({ '--color-primary': '#235739', '--color-secondary': '#7d4064', '--color-link': '#23438a' });
  const ignored = { section_color_mode: 'auto', section_text_color: '#000000',
    section_link_color: '#000000', section_icon_color: '#000000' };
  const light = designTokens(store, false, ignored);
  assert.equal(light['--rb-heading'], '#235739');
  assert.equal(light['--rb-copy'], '#585961');
  assert.equal(light['--rb-link'], '#23438a');
  assert.equal(light['--rb-icon'], '#7d4064');
  assert.equal(designTokens(store, true, ignored)['--rb-copy'], '#e2e1e5');
  assert.equal(designTokens(hostWith({ '--color-secondary': '#7d4064' }), false)['--rb-link'], '#7d4064');
  const primaryOnly = designTokens(hostWith({ '--color-primary': '#235739' }), false);
  assert.equal(primaryOnly['--rb-link'], primaryOnly['--rb-heading']);
  assert.equal(primaryOnly['--rb-icon'], primaryOnly['--rb-heading']);
});

test('custom paragraph, link and icon choices are independent of the heading and CTA', () => {
  const store = hostWith({ '--color-primary': '#235739' });
  const initial = { section_color_mode: 'custom', section_button_color: '#881c53' };
  const roles = { section_text_color: '#38343b', section_link_color: '#35476e', section_icon_color: '#865723' };
  for (const dark of [false, true]) {
    const before = designTokens(store, dark, initial);
    const after = designTokens(store, dark, { ...initial, ...roles });
    for (const token of ['--rb-heading', '--rb-button', '--rb-on-button', '--rb-outline']) {
      assert.equal(after[token], before[token]);
    }
    const tokens = ['--rb-copy', '--rb-link', '--rb-icon'];
    for (const [index, [field, color]] of Object.entries(roles).entries()) {
      const oneChange = designTokens(store, dark, { ...initial, [field]: color });
      for (const token of tokens) {
        assert.equal(oneChange[token], token === tokens[index] ? after[token] : before[token]);
      }
      if (!dark) assert.equal(oneChange[tokens[index]], color);
    }
  }
});

test('FAQ heading and question colors can each override the primary independently', () => {
  const store = hostWith({ '--color-primary': '#235739' });
  const heading = { section_heading_color: '#743254' };
  const question = { section_question_color: '#3e4978' };
  for (const dark of [false, true]) {
    const defaults = designTokens(store, dark);
    const palette = settings => designTokens(store, dark, { section_color_mode: 'custom', ...settings });
    assert.deepEqual(designTokens(store, dark, { section_color_mode: 'auto', ...heading, ...question }), defaults);
    assert.deepEqual(palette({ section_heading_color: null, section_question_color: '' }), defaults);
    assert.deepEqual(palette({ ...heading, ...question }), { ...palette(heading), '--rb-question': palette(question)['--rb-question'] });
    assert.equal(palette(heading)['--rb-question'], defaults['--rb-accent']);
    assert.equal(palette(question)['--rb-heading'], defaults['--rb-accent']);
    if (!dark) {
      assert.equal(palette(heading)['--rb-heading'], heading.section_heading_color);
      assert.equal(palette(question)['--rb-question'], question.section_question_color);
    }
  }
});
