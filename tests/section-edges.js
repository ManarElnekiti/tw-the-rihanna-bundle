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
    [faq, '.faq', { questions: [{ question: 'Size?', answer: 'One size' }] }, ['details']],
    [start, '.inner', { surface: 'glass', show_mode_toggle: true }, ['.inner']],
    [new PageEnd(), '.inner', { surface: 'glass', message: 'Contact us',
      links_count: 1, link_1_label: 'Help', link_1_url: '#help' }, ['.inner', '.details']],
    [new Hero(), '.hero', { width_mode: 'contained', slides: [{ title: 'Shop' }, { title: 'Sale' }] }, ['.rb-slider-arrow']],
    [new FeaturedCards(), '.featured', { links: [{ title: 'Scarves' }, { title: 'Gloves' }] }, ['.card']],
    [features, '.product-features', { features: [{ title: 'Soft' }, { title: 'Warm' }] }, ['.feature']],
  ];
  const fullHero = new Hero();
  fullHero.config = { width_mode: 'full', slides: [{ title: 'Sale' }, { title: 'New' }] };
  for (const [component] of sections) host.append(component);
  host.append(fullHero);
  host.style.setProperty('--color-primary', '#195a89');
  host.style.setProperty('--color-background', '#f0eada');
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
      await fullHero.updateComplete;
      const storeBorder = getComputedStyle(fullHero.shadowRoot.querySelector('.rb-slider-arrow')).borderTop;
      for (const palette of ['auto', 'custom']) {
        for (const [component, , config] of sections) {
          const colorField = component instanceof PageStart || component instanceof PageEnd
            ? 'section_button_color' : 'section_heading_color';
          component.config = { ...config, section_color_mode: palette, [colorField]: '#a52667',
            section_light_background: '#f0eada' };
        }
        await Promise.all(sections.map(([component]) => component.updateComplete));
        const expected = getComputedStyle(start.shadowRoot.querySelector('.inner')).borderTop;
        if (!expected.startsWith('1px solid ') || (expected === storeBorder) !== (palette === 'auto')) {
          throw new Error(`Page Start did not follow its ${palette} border palette in ${mode} mode`);
        }
        for (const [component, , , selectors] of sections) {
          for (const selector of selectors) {
            const border = getComputedStyle(component.shadowRoot.querySelector(selector)).borderTop;
            if (border !== expected) throw new Error(`${component.localName} ${selector} border differs in ${mode}/${palette}`);
          }
        }
        if (getComputedStyle(fullHero.shadowRoot.querySelector('.rb-slider-arrow')).borderTop !== storeBorder) {
          throw new Error('A custom section changed its neighboring store-themed banner');
        }
      }
      for (const width of [360, 1920]) {
        host.style.width = width + 'px';
        const expected = faq.shadowRoot.querySelector('.faq').getBoundingClientRect();
        for (const [component, selector] of sections.slice(1)) {
          compareEdges(expected, component.shadowRoot.querySelector(selector).getBoundingClientRect(), component.localName);
        }
        compareEdges(host.getBoundingClientRect(), fullHero.shadowRoot.querySelector('.hero').getBoundingClientRect(), 'Full-width Hero');
      }
      const surface = getComputedStyle(features.shadowRoot.querySelector('.feature'));
      if (surface.backgroundImage !== 'none' || surface.boxShadow !== 'none') {
        throw new Error('Feature cards should have a flat surface in ' + mode + ' mode');
      }
    }
  } finally {
    host.remove();
    if (originalMode === null) root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', originalMode);
  }
}
