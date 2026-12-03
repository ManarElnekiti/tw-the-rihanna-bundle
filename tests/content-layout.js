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
}
