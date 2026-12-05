import Testimonials from '../src/components/rihanna-testimonials/index.ts';
import Faq from '../src/components/rihanna-faq/index.ts';

export async function checkTestimonials() {
  const quote = { name: { ar: 'سارة', en: 'Sara' }, quote: { ar: 'سهل الاستخدام', en: 'Easy to use' } };
  const host = document.createElement('div');
  const reviews = new Testimonials(), faq = new Faq();
  const page = document.documentElement;
  const originalMode = page.getAttribute('data-theme');
  host.style.cssText = 'position:absolute; width:820px; --color-primary:#195a89';
  host.append(reviews, faq);
  document.body.append(host);
  const root = reviews.shadowRoot;
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  try {
    faq.config = { questions: [{ question: 'Fit?', answer: 'Yes.' }] };
    reviews.config = { title: 'Reviews', testimonials: [{ name: 'Missing quote' }, { quote: 'Missing author' }] };
    await reviews.updateComplete;
    assert(!root.querySelector('section'), 'Empty or unattributed testimonials should leave no section');

    for (const [mode, lang] of [['light', 'ar'], ['dark', 'en']]) {
      page.dataset.theme = mode;
      reviews.lang = lang;
      reviews.config = { testimonials: [quote], autoplay: true };
      await Promise.resolve();
      await Promise.all([reviews.updateComplete, faq.updateComplete]);
      const single = root.querySelector('figure');
      assert(single?.querySelector('blockquote')?.textContent.trim() === quote.quote[lang] &&
        single.querySelector('figcaption')?.textContent.trim() === quote.name[lang], 'Missing localized quote or author');
      assert(!root.querySelector('.rb-slider,button') && single.querySelector('.avatar svg'), 'Single quote should be static with a fallback avatar');
      const storeBorder = getComputedStyle(faq.shadowRoot.querySelector('details')).borderTop;
      assert(getComputedStyle(single).borderTop === storeBorder, 'Testimonial should share the FAQ store border in ' + mode);

      reviews.config = { section_color_mode: 'custom', section_heading_color: '#993452',
        testimonials: [{ ...quote, avatar: '/assets/previews/rihanna-page-end.webp' }, quote] };
      host.style.width = '820px';
      await reviews.updateComplete;
      const list = root.querySelector('.rb-slider');
      assert(list?.children.length === 2 && list.scrollWidth <= list.clientWidth + 1 &&
        !root.querySelector('button'), 'Two quotes should both fit on tablet without arrows');
      const cardStyle = getComputedStyle(list.querySelector('figure'));
      assert(cardStyle.backgroundImage === 'none' && cardStyle.boxShadow === 'none', 'Testimonial cards should have a flat surface');
      assert(cardStyle.borderTop !== storeBorder &&
        getComputedStyle(faq.shadowRoot.querySelector('details')).borderTop === storeBorder,
      'Custom testimonial borders must be local to the instance');
      list.querySelector('.avatar img').dispatchEvent(new Event('error'));
      await reviews.updateComplete;
      assert(list.querySelectorAll('.avatar svg').length === 2 && list.querySelectorAll('blockquote').length === 2,
        'A failed avatar should keep the customer and quote visible');

      reviews.config = { testimonials: Array.from({ length: 5 }, () => quote) };
      await reviews.updateComplete;
      for (const [width, visible] of [[390, 1.25], [820, 2.25], [1440, 3.25]]) {
        host.style.width = width + 'px';
        const cardWidth = list.firstElementChild.getBoundingClientRect().width;
        const gap = parseFloat(getComputedStyle(list).columnGap);
        const expected = (list.clientWidth - Math.floor(visible) * gap) / visible;
        assert(Math.abs(cardWidth - expected) <= 1, 'Incorrect testimonial rail width at ' + width);
      }
      list.style.scrollBehavior = 'auto';
      list.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await reviews.updateComplete;
      assert(list.tabIndex === 0 && root.querySelector('[data-step="prev"]')?.disabled &&
        root.querySelector('[data-step="next"]')?.disabled === false,
      `Overflowing quotes should enable forward navigation in ${lang} (offset ${list.scrollLeft}, tabindex ${list.tabIndex})`);
      list.dispatchEvent(new KeyboardEvent('keydown', { key: lang === 'ar' ? 'ArrowLeft' : 'ArrowRight', bubbles: true }));
      assert(Math.abs(list.scrollLeft) > 1, 'Forward arrow key should scroll in ' + lang);
      list.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
      assert(Math.abs(list.scrollLeft) < 1, 'Home should return to the first testimonial in ' + lang);
    }
  } finally {
    host.remove();
    if (originalMode === null) page.removeAttribute('data-theme');
    else page.setAttribute('data-theme', originalMode);
  }
}
