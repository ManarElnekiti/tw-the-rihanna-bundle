export async function checkContentLayouts() {
  window.Salla = window.salla = { status: 'ready', async onReady() {}, log() {}, event: { emit() {} }, config: { get() {} } };
  await import('@salla.sa/twilight-bundles');
  await customElements.whenDefined('salla-custom-component');
  const { default: FeaturedCards } = await import('../src/components/rihanna-visual-links/index.ts');
  const { default: Faq } = await import('../src/components/rihanna-faq/index.ts');
  const cards = new FeaturedCards();
  const faq = new Faq();
  const links = Array.from({ length: 6 }, () => ({ title: 'Card', image: '/assets/previews/rihanna-page-end.webp' }));
  faq.config = { surface: 'glass', questions: [{ question: 'Question', answer: 'Answer' }] };
  document.body.append(faq, cards);
  try {
    await faq.updateComplete;
    for (const preset of ['compact-media', 'portrait-collection', 'landscape-overlay', 'editorial-list',
      'editorial-landscape', 'mosaic', 'mini-horizontal-cards']) {
      cards.config = { preset, links, surface: 'glass', display_mode: 'rail', autoplay: true, mobile_cards: 'two' };
      await cards.updateComplete;
      const rail = ['compact-media', 'portrait-collection', 'landscape-overlay'].includes(preset);
      if (!!cards.shadowRoot.querySelector('.rb-slider') !== rail ||
          !!cards.shadowRoot.querySelector('[data-mobile="two"]') !== rail) {
        throw new Error('Unexpected rail settings for ' + preset);
      }
      if (rail) {
        await cards.updateComplete;
        const controls = Array.from(cards.shadowRoot.querySelectorAll('.rail button'), button => button.dataset.step);
        if (controls.join(',') !== 'prev,next') throw new Error('Expected only previous and next controls for ' + preset);
      }
      for (const host of [faq, cards]) {
        const section = host.shadowRoot.querySelector('section');
        if (section.hasAttribute('data-glass') || section.querySelector('.inner')) throw new Error('Unexpected outer panel');
      }
      const rect = selector => cards.shadowRoot.querySelector(selector).getBoundingClientRect();
      const media = rect('.media'), caption = rect('.copy'), card = rect('.card');
      if (preset === 'mini-horizontal-cards') {
        if (media.right > caption.left && caption.right > media.left) throw new Error('Mini card text overlaps its thumbnail');
      } else if (Math.abs(media.bottom - caption.bottom) > 1 || Math.abs(card.bottom - caption.bottom) > 2) {
        throw new Error('Expected a bottom overlay for ' + preset);
      }
    }
  } finally {
    faq.remove();
    cards.remove();
  }
  await checkHeroLayout();
}

async function checkHeroLayout() {
  const { default: HeroBanner } = await import('../src/components/rihanna-hero-banner/index.ts');
  const hero = new HeroBanner();
  const first = { title: 'First offer', image: '/assets/previews/rihanna-page-end.webp' };
  hero.config = { slides: [first] };
  document.body.append(hero);
  try {
    await hero.updateComplete;
    const root = hero.shadowRoot;
    if (root.querySelector('button')) throw new Error('A single banner should be static');
    hero.config = { width_mode: 'contained', content_layout: 'separate', autoplay: true,
      slides: [first, { title: 'Short text-only slide' }, { image: '/assets/previews/rihanna-page-start.webp' }] };
    await hero.updateComplete;
    const next = root.querySelector('[data-step="next"]');
    const dots = [...root.querySelectorAll('.page-dot')];
    if (dots.length !== 3) throw new Error('Expected one page button per slide');
    const arrows = root.querySelectorAll('.hero-arrows button');
    if (arrows.length !== 2 || root.querySelectorAll('button').length !== dots.length + arrows.length) {
      throw new Error('A rotating banner should expose only its arrows and page buttons');
    }
    if (hero.clientWidth >= 768) {
      const active = root.querySelector('[data-hero-viewport]');
      const photo = active.querySelector('.media').getBoundingClientRect();
      const copy = active.querySelector('.copy').getBoundingClientRect();
      if (Math.abs(copy.width - photo.width) > 1 || Math.min(copy.right, photo.right) - Math.max(copy.left, photo.left) > 1) {
        throw new Error('Separate content and image should occupy two equal columns');
      }
    }
    const pagination = root.querySelector('.pagination');
    const position = pagination.getBoundingClientRect();
    for (const i of [2, 0, 1]) {
      dots[i].click();
      await hero.updateComplete;
      const slides = [...root.querySelectorAll('.slide')];
      if (slides.findIndex(slide => !slide.inert) !== i || slides.filter(slide => !slide.inert).length !== 1 ||
          root.querySelector('.page-dot[aria-current="true"]') !== dots[i]) {
        throw new Error('The selected page should match the visible slide');
      }
      if (i === 2 && next.getAttribute('aria-disabled') !== 'true') throw new Error('Expected a disabled forward arrow');
      if (root.querySelector('.slide[inert] img')) throw new Error('An inactive banner loaded its artwork');
      const rect = pagination.getBoundingClientRect();
      if (Math.abs(rect.top - position.top) > 1 || Math.abs(rect.left - position.left) > 1) {
        throw new Error('The hero controls moved between slides');
      }
    }
  } finally {
    hero.remove();
  }
}
