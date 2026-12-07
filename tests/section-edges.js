import PageStart from '../src/components/rihanna-page-start/index.ts';
import PageEnd from '../src/components/rihanna-page-end/index.ts';
import Hero from '../src/components/rihanna-hero-banner/index.ts';
import Faq from '../src/components/rihanna-faq/index.ts';
import FeaturedCards from '../src/components/rihanna-visual-links/index.ts';
import ProductFeatures from '../src/components/rihanna-product-features/index.ts';
import ProcessSteps from '../src/components/rihanna-process-steps/index.ts';
import StoreBenefits from '../src/components/rihanna-benefits/index.ts';
import Testimonials from '../src/components/rihanna-testimonials/index.ts';
import CollectionHotspots from '../src/components/rihanna-collection-hotspots/index.ts';

export async function checkSectionEdges() {
  const host = document.createElement('div');
  const root = document.documentElement;
  const originalMode = root.getAttribute('data-theme');
  const faq = new Faq(), start = new PageStart(), end = new PageEnd(), features = new ProductFeatures();
  const steps = new ProcessSteps();
  const testimonials = new Testimonials();
  const benefits = new StoreBenefits();
  const collection = new CollectionHotspots();
  const sections = [
    [faq, '.faq', { open_first: true, questions: [
      { question: 'Size?', answer: 'One size' }, { question: 'Material?', answer: 'Cotton' },
    ] }, ['details']],
    [start, '.inner', { surface: 'glass', show_mode_toggle: true }, ['.inner']],
    [end, '.inner', { surface: 'glass', message: 'Contact us',
      links_count: 1, link_1_label: 'Help', link_1_url: '#help' }, ['.inner', '.details']],
    [new Hero(), '.hero', { width_mode: 'contained', slides: [{ title: 'Shop' }, { title: 'Sale' }] }, ['.rb-slider-arrow']],
    [new FeaturedCards(), '.featured', { links: [{ title: 'Scarves' }, { title: 'Gloves' }] }, ['.card']],
    [features, '.product-features', { features: [{ title: 'Soft' }, { title: 'Warm' }] }, ['.feature']],
    [steps, '.composition', { steps: [{ title: 'Choose' }] }, ['.step-number']],
    [benefits, '.benefits', { benefits: [{ title: 'Delivery', image: '/assets/previews/rihanna-page-start.webp' }] }, ['.card']],
    [testimonials, '.testimonials', { testimonials: [{ name: 'Sara', quote: 'Lovely' }] }, ['figure']],
    [collection, '.collection', { image: '/assets/previews/rihanna-page-start.webp' }, []],
  ];
  const fullHero = new Hero();
  fullHero.config = { width_mode: 'full', slides: [{ title: 'Sale' }, { title: 'New' }] };
  for (const [component] of sections) host.append(component);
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
    for (const palette of ['auto', 'custom']) {
      for (const [component, , config] of sections) {
        const colorField = component === start || component === end ? 'section_button_color' : 'section_heading_color';
        component.config = { ...config, section_color_mode: palette, [colorField]: '#a52667',
          section_light_background: '#f0eada' };
      }
      let lightBorder;
      for (const [mode, lang] of [['light', 'ar'], ['dark', 'en']]) {
        root.dataset.theme = mode;
        host.style.setProperty('--color-primary', mode === 'light' ? '#195a89' : '#95cdf5');
        host.style.setProperty('--color-background', mode === 'light' ? '#f0eada' : '#18191e');
        for (const [component] of sections) component.lang = lang;
        await Promise.resolve();
        await Promise.all([fullHero.updateComplete, ...sections.map(([component]) => component.updateComplete)]);
        const adaptiveBorder = getComputedStyle(faq.shadowRoot.querySelector('details')).borderTop;
        const storeBorder = getComputedStyle(fullHero.shadowRoot.querySelector('.rb-slider-arrow')).borderTop;
        if (!adaptiveBorder.startsWith('1px solid ') || (adaptiveBorder === storeBorder) !== (palette === 'auto')) {
          throw new Error(`FAQ did not follow its ${palette} border palette in ${mode} mode`);
        }
        if (mode === 'light') lightBorder = adaptiveBorder;
        else if (adaptiveBorder === lightBorder) throw new Error('FAQ should adapt its border to the dark surface');
        for (const [component, , , selectors] of sections) {
          for (const selector of selectors) {
            const border = getComputedStyle(component.shadowRoot.querySelector(selector)).borderTop;
            if (border !== adaptiveBorder) throw new Error(`${component.localName} ${selector} border differs in ${mode}/${palette}`);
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
        const badgeShadow = getComputedStyle(steps.shadowRoot.querySelector('.step-number')).boxShadow;
        if (!badgeShadow.includes('inset')) throw new Error('Step badges should have an inset shadow');
        const collectionEdge = getComputedStyle(collection.shadowRoot.querySelector('.collection'), '::after');
        if (collectionEdge.pointerEvents !== 'none' || !collectionEdge.boxShadow.includes('inset') ||
            ((mode === 'dark' || palette === 'custom') && collectionEdge.boxShadow !== badgeShadow)) {
          throw new Error('The collection should share the inset shadow without covering its controls');
        }
        for (const surface of [
          features.shadowRoot.querySelector('.feature'), testimonials.shadowRoot.querySelector('.card'),
          benefits.shadowRoot.querySelector('.card'),
          faq.shadowRoot.querySelector('details[open]'), faq.shadowRoot.querySelector('details:not([open])'),
        ]) {
          const style = getComputedStyle(surface);
          if (style.backgroundImage !== 'none' || style.boxShadow !== badgeShadow) {
            throw new Error(`${surface.tagName} should have a flat fill and the step badge shadow in ${mode}/${palette}`);
          }
        }
      }
    }
  } finally {
    host.remove();
    if (originalMode === null) root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', originalMode);
  }
}
