const close = (first, second) => Math.abs(first - second) <= 1;
const spansSameColumn = (first, second) => close(first.left, second.left) && close(first.right, second.right);

function checkMosaics(board, rtl) {
  const rect = slot => board.querySelector('[data-slot="' + slot + '"]').getBoundingClientRect();
  const intro = rect('intro'), inner = rect('photo-1'), outer = rect('photo-2');
  if (!close(inner.top, outer.top) || inner.top < intro.bottom || inner.width <= outer.width ||
      !close(intro.left, Math.min(inner.left, outer.left)) || !close(intro.right, Math.max(inner.right, outer.right)) ||
      (rtl ? inner.right > outer.left : inner.left < outer.right)) {
    throw new Error('Expected the headline above its wide inner photo and narrow outer photo');
  }
  const feature = rect('feature'), story = rect('story'), offer = rect('offer'), tall = rect('photo-3');
  if (!spansSameColumn(feature, story) || !spansSameColumn(offer, tall) || feature.width <= offer.width ||
      !close(feature.top, offer.top) || !close(story.bottom, tall.bottom) ||
      story.top < feature.bottom || tall.top < offer.bottom || feature.bottom <= offer.bottom ||
      (rtl ? feature.left < offer.right : feature.right > offer.left)) {
    throw new Error('Expected feature and story beside the staggered offer and photo, mirrored for Arabic');
  }
}

export async function checkInspirationBoard() {
  const { default: InspirationBoard } = await import('../src/components/rihanna-inspiration-board/index.ts');
  const photo = '/assets/previews/rihanna-page-end.webp';
  for (const lang of ['ar', 'en']) {
    const rtl = lang === 'ar';
    const host = new InspirationBoard();
    host.lang = lang;
    host.config = { title: 'A ritual', feature_title: 'Morning', feature_image: photo,
      story_image: photo, story_title: 'Ingredients', story_url: '/our-story', story_link_label: 'Read more',
      offer_value: '15%', offer_caption: 'Member offer', photo_1: photo, photo_2: photo, photo_3: photo };
    document.body.append(host);
    try {
      await host.updateComplete;
      const root = host.shadowRoot;
      const board = root.querySelector('.board');
      const gallery = board?.querySelector('[data-panel="gallery"]');
      const editorial = board?.querySelector('[data-panel="editorial"]');
      if (!board?.hasAttribute('data-complete') || board.children.length !== 2 ||
          gallery?.querySelectorAll('.tile').length !== 3 || editorial?.querySelectorAll('.tile').length !== 4 ||
          editorial.querySelector('[data-slot="story"]')?.getAttribute('href') !== new URL('/our-story', document.baseURI).href) {
        throw new Error('Expected the two inspiration mosaics with the configured story link');
      }
      checkMosaics(board, rtl);
      // Paint the backing on white, the brightest possible uploaded photo.
      const caption = editorial.querySelector('.caption span');
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      context.fillStyle = 'white';
      context.fillRect(0, 0, 1, 1);
      context.fillStyle = getComputedStyle(caption).backgroundColor;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
      const lin = channel => channel <= 10 ? channel / 3294.6 : ((channel / 255 + .055) / 1.055) ** 2.4;
      const contrast = 1.05 / (.2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b) + .05);
      if (getComputedStyle(caption).color !== 'rgb(255, 255, 255)' || contrast < 4.5) {
        throw new Error('The feature caption must stay readable over bright photographs');
      }
      if (host.clientWidth < 768) {
        const bounds = board.getBoundingClientRect();
        if (board.scrollWidth <= board.clientWidth || bounds.width > host.clientWidth + 1 ||
            getComputedStyle(board).scrollbarWidth !== 'none') {
          throw new Error('The mobile board should scroll inside its own viewport with the scrollbar hidden');
        }
        board.focus({ preventScroll: true });
        if (root.activeElement !== board || !board.getAttribute('aria-label')) {
          throw new Error('Keyboard users should be able to focus the labeled scroll area');
        }
        const checkPage = panel => {
          const page = panel.getBoundingClientRect();
          const first = panel === gallery;
          const edge = first === rtl ? 'right' : 'left';
          const other = (first ? editorial : gallery).getBoundingClientRect();
          const visible = Math.min(bounds.right, other.right) - Math.max(bounds.left, other.left);
          const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
          if (!close(page[edge], bounds[edge]) || !close(visible, rem) ||
              getComputedStyle(panel).scrollSnapAlign !== 'start' ||
              ![...panel.children].every(tile => {
                const box = tile.getBoundingClientRect();
                return box.left >= page.left - 1 && box.right <= page.right + 1 &&
                  box.top >= page.top - 1 && box.bottom <= page.bottom + 1;
              })) {
            throw new Error('Expected a complete ' + panel.dataset.panel + ' mosaic with a small glimpse of its neighbor');
          }
        };
        checkPage(gallery);
        for (const [direction, panel] of [[1, editorial], [-1, gallery]]) {
          board.scrollBy({ left: (rtl ? -1 : 1) * direction * board.clientWidth, behavior: 'instant' });
          await new Promise(resolve => requestAnimationFrame(resolve));
          checkPage(panel);
        }
      } else {
        const intro = gallery.querySelector('[data-slot="intro"]').getBoundingClientRect();
        const feature = editorial.querySelector('[data-slot="feature"]').getBoundingClientRect();
        if (board.scrollWidth > board.clientWidth + 1 ||
            (rtl ? feature.right > intro.left + 1 : feature.left < intro.right - 1)) {
          throw new Error('The two desktop mosaics should share one row');
        }
      }
      for (const value of ['١٥٪', '15%', 'خصم', 'Sale']) {
        host.config = { offer_value: value };
        await host.updateComplete;
        const offer = root.querySelector('[data-slot="offer"]');
        const amount = offer.querySelector('bdi');
        const range = document.createRange();
        range.selectNodeContents(amount);
        const text = range.getBoundingClientRect();
        const card = offer.getBoundingClientRect();
        const padding = parseFloat(getComputedStyle(offer).paddingInlineStart);
        const inset = rtl ? card.right - text.right : text.left - card.left;
        if (amount.textContent !== value || !close(inset, padding)) {
          throw new Error('Expected the isolated offer value ' + value + ' at the ' + lang + ' reading edge');
        }
      }
      host.config = { story_title: 'Ingredients', story_link_label: 'Read more', story_url: 'javascript:void(0)' };
      await host.updateComplete;
      const single = root.querySelector('.board');
      if (root.querySelector('a, .story-link, [data-complete]') || single?.children.length !== 1 ||
          !single.querySelector('[data-panel="editorial"] [data-slot="story"]:only-child') ||
          single.scrollWidth > single.clientWidth + 1 || (host.clientWidth < 768 &&
            !close(single.firstElementChild.getBoundingClientRect().width, single.clientWidth))) {
        throw new Error('A single story should have no empty page, horizontal overflow or invalid link');
      }
    } finally {
      host.remove();
    }
  }
}
