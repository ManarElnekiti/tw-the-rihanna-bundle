import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { installTemplateSaveCompatibility } from '../preview/template-save.js';

const base = 'https://merchant.example/';
let definition, heroLayout, readSlides, server;
before(async () => {
  const manifest = JSON.parse(await readFile(new URL('../twilight-bundle.json', import.meta.url)));
  definition = manifest.components.find(component => component.name === 'rihanna-hero-banner');
  server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, hmr: false, watch: null } });
  ({ heroLayout, readSlides } = await server.ssrLoadModule('/src/components/rihanna-hero-banner/settings.ts'));
});
after(() => server?.close());

test('banner width and content layout are independent and older templates retain their layout', () => {
  const field = id => definition.fields.find(f => f.id === id);
  assert.deepEqual(heroLayout(), { width: 'full', content: 'separate', shade: 'medium' });
  assert.equal(field('width_mode').value, 'full');
  assert.equal(field('content_layout').value, 'separate');
  for (const width of field('width_mode').options) {
    for (const content of field('content_layout').options) {
      assert.deepEqual(heroLayout({ width_mode: [width], content_layout: [content] }),
        { width: width.value, content: content.value, shade: 'medium' });
    }
  }
});

test('overlay shading belongs to the banner and crop focus belongs to each slide', () => {
  const shade = definition.fields.find(f => f.id === 'overlay_strength');
  // Native conditions omit a hidden field when a named template is saved.
  assert.equal(shade.conditions, undefined);
  assert.equal(shade.value, heroLayout().shade);
  assert.deepEqual(shade.options.map(o => o.value), ['none', 'soft', 'medium', 'strong']);
  for (const option of shade.options) {
    assert.equal(heroLayout({ overlay_strength: [option] }).shade, option.value);
  }
  const focus = definition.fields.find(f => f.id === 'slides').fields.find(f => f.id === 'slides.image_focus');
  assert.equal(focus.value, 'center');
  const rows = ['left', 'center', 'right'].map(position => ({
    'slides.title': position, 'slides.image_focus': [focus.options.find(o => o.value === position)],
  }));
  rows.push({ 'slides.title': 'Saved before this setting existed' });
  assert.deepEqual(readSlides(rows, 'ar', base).map(slide => slide.focus), ['left', 'center', 'right', 'center']);
});

test('a new banner opens with one editable row, no sample offer and rotation off', () => {
  const field = id => definition.fields.find(f => f.id === id);
  const slides = field('slides');
  assert.equal(slides.minLength, 1);
  assert.equal(slides.maxLength, 5);
  assert.equal(slides.value.length, 1);
  assert.deepEqual(readSlides(slides.value, 'en', base), []);
  assert.equal(field('autoplay').value, false);
  const rows = [null, { cta_label: 'Buy' }, { url: '/shop' }, { image: '#', mobile_image: 'javascript:void(0)' },
    ...Array.from({ length: 6 }, (_, i) => ({ title: String(i) }))];
  assert.deepEqual(readSlides(rows, 'en', base).map(s => s.title), ['0', '1', '2', '3', '4']);
});

test('mobile-only images, localized copy and optional buttons survive every supported row shape', () => {
  const fields = { mobile_image: { url: '/mobile.webp', alt: { ar: 'عطر', en: 'Fragrance' } },
    title: { ar: 'عطر جديد', en: 'New fragrance' }, description: { ar: 'إصدار محدود' },
    cta_label: { ar: 'تسوق الآن', en: 'Shop now' }, url: '/offers' };
  const prefixed = Object.fromEntries(Object.entries(fields).map(([k, v]) => ['slides.' + k, v]));
  for (const rows of [[fields], [prefixed], { slides: [{ slides: fields }] }]) {
    const [slide] = readSlides(rows, 'en', base);
    assert.equal(slide.image, base + 'mobile.webp');
    assert.equal(slide.mobileImage, slide.image);
    assert.equal(slide.title, 'New fragrance');
    assert.equal(slide.alt, 'Fragrance');
    assert.equal(slide.description, 'إصدار محدود');
    assert.deepEqual(slide.action, { label: 'Shop now', href: base + 'offers' });
    assert.equal(readSlides(rows, 'ar', base)[0].action.label, 'تسوق الآن');
  }
  assert.equal(readSlides([{ ...fields, url: 'javascript:void(0)' }], 'en', base)[0].action, undefined);
});

test('a failed desktop image uses the mobile artwork and its description; copy can stand alone', () => {
  const row = { image: { url: '/wide.webp', alt: 'Wide artwork' }, mobile_image: { url: '/crop.webp', alt: 'Portrait artwork' } };
  const failed = new Set([base + 'wide.webp']);
  const [slide] = readSlides([row], 'en', base, failed);
  assert.equal(slide.image, base + 'crop.webp');
  assert.equal(slide.alt, 'Portrait artwork');
  failed.add(base + 'crop.webp');
  const remaining = readSlides([row, { ...row, title: 'Offer' }], 'en', base, failed);
  assert.deepEqual(remaining.map(item => [item.title, item.image, item.alt]), [['Offer', '', '']]);
});

test('saving a banner template preserves its layout and each slide’s image and destination on reopen', async t => {
  const previous = globalThis.window;
  globalThis.window = { Salla: { url: { get: p => base + 'ar/' + p } } };
  t.after(() => { if (previous === undefined) delete globalThis.window; else globalThis.window = previous; });
  const rows = [
    { 'slides.title': 'First', 'slides.image': '/first.webp', 'slides.mobile_image': '/mobile.webp',
      'slides.image_focus': [{ value: 'left' }], 'slides.cta_label': 'Shop',
      'slides.url__type': [{ value: 'products' }], 'slides.url': [{ label: 'Perfume', value: 73 }] },
    { 'slides.title': 'Second', 'slides.image_focus': [{ value: 'right' }], 'slides.cta_label': 'Quote',
      'slides.url__type': [{ value: 'custom' }], 'slides.url': '/quote' },
  ];
  const data = { slides: rows, autoplay: false, width_mode: 'contained', content_layout: 'overlay', overlay_strength: 'strong' };
  const storage = new Map([['form-builder::data_' + definition.name, JSON.stringify(data)]]);
  const editor = { localStorage: { getItem: k => storage.get(k) }, fetch: async (_, options) => JSON.parse(options.body) };
  installTemplateSaveCompatibility(editor);
  const saved = await editor.fetch('/__salla_demo/templates', { method: 'POST', body: JSON.stringify({ components: [definition] }) });
  const fields = saved.components[0].fields;
  for (const id of ['width_mode', 'content_layout', 'overlay_strength']) {
    const field = fields.find(f => f.id === id);
    assert.equal(field.value, data[id]);
    assert.equal(field.selected[0].value, data[id]);
  }
  const savedRows = fields.find(f => f.id === 'slides').value;
  assert.deepEqual(savedRows.map(row => row['slides.url__type']), ['products', 'custom']);
  const slides = readSlides(savedRows, 'en', base);
  assert.deepEqual(slides.map(s => s.focus), ['left', 'right']);
  assert.deepEqual(slides.map(s => s.action.href), [base + 'ar/redirect/products/73', base + 'quote']);
  assert.equal(slides[0].image, base + 'first.webp');
  assert.equal(slides[0].mobileImage, base + 'mobile.webp');
});

test('store palette keeps all four merchant color fields in the native form submission', () => {
  const values = { section_heading_color: '#245121', section_text_color: '#123456',
    section_button_color: '#cb2389', section_light_background: '#f0a121' };
  const schemaKey = 'form-builder::' + definition.name;
  const storedFields = definition.fields.map(field => {
    if (field.id === 'section_color_mode') return { ...field, format: 'dropdown-list' };
    return field.id in values ? { ...field, value: values[field.id] } : field;
  });
  const storage = new Map([[schemaKey, JSON.stringify(storedFields)]]);
  installTemplateSaveCompatibility({
    customComponentsRaw: { [definition.name]: definition },
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    fetch() {},
  });
  const fields = JSON.parse(storage.get(schemaKey));
  const palette = fields.find(f => f.id === 'section_color_mode');
  assert.equal(palette.format, 'radio-list');
  assert.equal(palette.value, 'auto');
  for (const [id, value] of Object.entries(values)) {
    const field = fields.find(f => f.id === id);
    assert.equal(field.conditions, undefined);
    assert.equal(field.value, value);
  }
});
