import PageStart from '../src/components/rihanna-page-start/index.ts';
import PageEnd from '../src/components/rihanna-page-end/index.ts';
import Hero from '../src/components/rihanna-hero-banner/index.ts';
import Faq from '../src/components/rihanna-faq/index.ts';
import FeaturedCards from '../src/components/rihanna-visual-links/index.ts';
import ProductFeatures from '../src/components/rihanna-product-features/index.ts';

export async function checkSectionEdges() {
  const host = document.createElement('div');
  const root = document.documentElement;
  const originalMode = root.getAttribute('data-theme');
  const faq = new Faq(), start = new PageStart(), features = new ProductFeatures();
  const sections = [
    [faq, '.faq', { questions: [{ question: 'Size?', answer: 'One size' }] }],
    [start, '.inner', { surface: 'glass', show_mode_toggle: true }],
    [new PageEnd(), '.inner', { surface: 'glass', message: 'Contact us' }],
    [new Hero(), '.hero', { width_mode: 'contained', slides: [{ title: 'Shop' }] }],
    [new FeaturedCards(), '.featured', { links: [{ title: 'Scarves' }, { title: 'Gloves' }] }],
    [features, '.product-features', { features: [{ title: 'Soft' }, { title: 'Warm' }] }],
  ];
  const fullHero = new Hero();
  fullHero.config = { width_mode: 'full', slides: [{ title: 'Sale' }] };
  for (const [component, , config] of sections) {
    component.config = { ...config, section_color_mode: 'custom', section_light_background: '#f0eada' };
    host.append(component);
  }
  host.append(fullHero);
  host.style.position = 'absolute';
  document.body.append(host);

  function compareEdges(expected, actual, label) {
    if (Math.abs(expected.left - actual.left) > 1 || Math.abs(expected.right - actual.right) > 1) {
      throw new Error(`${label} edges differ: ${actual.left}–${actual.right}, expected ${expected.left}–${expected.right}`);
    }
  }
  try {
    await fullHero.updateComplete;
    for (const [mode, lang] of [['light', 'ar'], ['dark', 'en']]) {
      root.dataset.theme = mode;
      for (const [component] of sections) component.lang = lang;
      await Promise.resolve(); // Let the hosts observe mode and language before reading layout.
      await Promise.all(sections.map(([component]) => component.updateComplete));
      for (const width of [360, 1920]) {
        host.style.width = width + 'px';
        const expected = faq.shadowRoot.querySelector('.faq').getBoundingClientRect();
        for (const [component, selector] of sections.slice(1)) {
          compareEdges(expected, component.shadowRoot.querySelector(selector).getBoundingClientRect(), component.localName);
        }
        compareEdges(host.getBoundingClientRect(), fullHero.shadowRoot.querySelector('.hero').getBoundingClientRect(), 'Full-width Hero');
      }
      const frame = getComputedStyle(start.shadowRoot.querySelector('.inner'));
      const surface = getComputedStyle(features.shadowRoot.querySelector('.feature'));
      if (frame.borderTopStyle !== 'solid' || surface.borderTop !== frame.borderTop ||
          surface.backgroundImage !== 'none' || surface.boxShadow !== 'none') {
        throw new Error('Feature cards should have the Page Start border and a flat surface in ' + mode + ' mode');
      }
    }
  } finally {
    host.remove();
    if (originalMode === null) root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', originalMode);
  }
}
