export async function checkInspirationBoard() {
  const { default: InspirationBoard } = await import('../src/components/rihanna-inspiration-board/index.ts');
  const photo = '/assets/previews/rihanna-page-end.webp';
  for (const lang of ['ar', 'en']) {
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
      const tile = slot => board.querySelector('[data-slot="' + slot + '"]');
      if (!board?.hasAttribute('data-complete') || board.children.length !== 7 ||
          tile('story')?.getAttribute('href') !== new URL('/our-story', document.baseURI).href) {
        throw new Error('Expected a complete inspiration board with its configured story destination');
      }
      const bounds = board.getBoundingClientRect();
      if (host.clientWidth < 768) {
        if (board.scrollWidth <= board.clientWidth || bounds.width > host.clientWidth + 1) {
          throw new Error('The mobile board should scroll inside its own viewport');
        }
        board.focus({ preventScroll: true });
        if (root.activeElement !== board || !board.getAttribute('aria-label')) {
          throw new Error('Keyboard users should be able to focus the labeled scroll area');
        }
        const first = tile('intro').getBoundingClientRect();
        if (first.left < bounds.left - 1 || first.right > bounds.right + 1) {
          throw new Error('The headline should be visible at the beginning of the mobile board');
        }
        board.scrollTo({ left: (lang === 'ar' ? -1 : 1) * board.scrollWidth, behavior: 'instant' });
        await new Promise(resolve => requestAnimationFrame(resolve));
        const last = tile('photo-3').getBoundingClientRect();
        if (last.left < bounds.left - 1 || last.right > bounds.right + 1) {
          throw new Error('The last tile should be reachable in both mobile scroll directions');
        }
      } else {
        const intro = tile('intro').getBoundingClientRect();
        const feature = tile('feature').getBoundingClientRect();
        const photo1 = tile('photo-1').getBoundingClientRect();
        if (board.scrollWidth > board.clientWidth + 1 || photo1.top < intro.bottom - 1 ||
            (lang === 'ar' ? feature.right > intro.left + 1 : feature.left < intro.right - 1)) {
          throw new Error('The desktop mosaic should mirror its headline and photo groups');
        }
      }
      host.config = { story_title: 'Ingredients', story_link_label: 'Read more', story_url: 'javascript:void(0)' };
      await host.updateComplete;
      if (root.querySelector('a, .story-link, [data-complete]') || root.querySelectorAll('.tile').length !== 1) {
        throw new Error('Only the populated story should render when its link is unavailable');
      }
    } finally {
      host.remove();
    }
  }
}
