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
        const controls = [...cards.shadowRoot.querySelectorAll('.rail button')];
        if (controls.map(button => button.dataset.step).join(',') !== 'prev,next' || !controls[0].disabled) {
          throw new Error('Expected a native disabled previous arrow at the start of ' + preset);
        }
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
  await checkProductFeatures();
  await checkCollectionHotspots();
  const { checkProductComparison } = await import('./product-comparison-layout.js');
  await checkProductComparison();
  const { checkInspirationBoard } = await import('./inspiration-board-layout.js');
  await checkInspirationBoard();
  const { checkSectionEdges } = await import('./section-edges.js');
  await checkSectionEdges();
  const { checkTestimonials } = await import('./testimonials-layout.js');
  await checkTestimonials();
}

async function checkCollectionHotspots() {
  const { default: CollectionHotspots } = await import('../src/components/rihanna-collection-hotspots/index.ts');
  const { default: HeroBanner } = await import('../src/components/rihanna-hero-banner/index.ts');
  const sdk = window.Salla;
  const original = sdk.product;
  let releaseCream, creamRequested = false;
  const cream = new Promise(resolve => { releaseCream = resolve; });
  const serum = { id: 32, name: 'Rose serum', price: 29, currency: 'SAR', url: '/serum/p32' };
  const longSetName = 'Regular set with matching accessories '.repeat(40).trim();
  let serumData = serum;
  let retryCount = 0, releaseGroup;
  const pendingGroup = new Promise(resolve => { releaseGroup = resolve; });
  sdk.product = { async getDetails(id) {
    if (Number(id) === 100) return { data: { id: 100, name: 'Gift set', price: 59, currency: 'SAR',
      is_on_sale: true, sale_price: 59, regular_price: 80, url: '/collection/p100' } };
    if (Number(id) === 101) return { data: { id: 101, name: longSetName, price: 80, currency: 'SAR', url: '/collection/p101' } };
    if (Number(id) === 102) {
      if (++retryCount === 1) throw new Error('Catalogue temporarily unavailable');
      return pendingGroup;
    }
    if (Number(id) === 32) return { data: serumData };
    creamRequested = true;
    return cream;
  } };
  async function waitFor(predicate, failure) {
    const deadline = performance.now() + 1500;
    while (!predicate()) {
      if (performance.now() >= deadline) throw new Error(failure);
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
  }
  const config = { image: { url: '/assets/previews/rihanna-page-end.webp', alt: 'Gift collection' },
    action_label: 'Shop the set', action_url: '/set/p100?campaign=spring', points: [
    { product: [{ value: 21, label: 'Moisturizing cream '.repeat(40) }], x: 35, y: 35 }, { product: 32, x: 65, y: 65 },
  ] };
  const hero = new HeroBanner();
  hero.config = { width_mode: 'contained', content_layout: 'overlay', slides: [{ image: config.image, title: 'Offer' }] };
  document.body.append(hero);
  const hosts = ['ar', 'en'].map(lang => {
    const host = new CollectionHotspots();
    host.lang = lang;
    host.config = config;
    document.body.append(host);
    return host;
  });
  const inside = (a, b) => a.left >= b.left - 1 && a.top >= b.top - 1 &&
    a.right <= b.right + 1 && a.bottom <= b.bottom + 1;
  try {
    await Promise.all([hero.updateComplete, ...hosts.map(host => host.updateComplete)]);
    const bannerHeight = hero.shadowRoot.querySelector('.hero').getBoundingClientRect().height;
    const square = window.matchMedia('(width < 600px)').matches;
    for (const host of hosts) {
      const root = host.shadowRoot;
      const dots = root.querySelectorAll('.dot');
      const upload = root.querySelector('img');
      await upload.decode();
      await waitFor(() => root.querySelector('.discount'), 'The discounted collection should display its savings');
      if (getComputedStyle(root.querySelector('.current-price')).color !== getComputedStyle(root.querySelector('.discount')).color) {
        throw new Error('The discounted price should use the sale accent');
      }
      const sale = root.querySelector('.current-price').getBoundingClientRect();
      const list = root.querySelector('.original-price').getBoundingClientRect();
      const savings = root.querySelector('.discount').getBoundingClientRect();
      if (sale.bottom > Math.min(list.top, savings.top) + 1 || Math.min(list.bottom, savings.bottom) <= Math.max(list.top, savings.top)) {
        throw new Error('The original price and savings should share the row below the current price');
      }
      const image = upload.getBoundingClientRect();
      const panel = root.querySelector('.collection-info').getBoundingClientRect();
      const group = root.querySelector('.group-action a');
      if (dots.length !== 2 || !image.width || upload.alt !== config.image.alt || root.querySelector('.product-card') ||
          group?.getAttribute('href') !== new URL(config.action_url, document.baseURI).href) {
        throw new Error('The collection should use the uploaded photo, two dots and the configured group link');
      }
      if (host.clientWidth >= 1024) {
        const collection = root.querySelector('.collection').getBoundingClientRect();
        if (Math.abs(collection.height - bannerHeight) > 2 || Math.abs(image.height - panel.height) > 1 ||
            Math.abs(collection.height - image.height) > 2) {
          throw new Error('The desktop collection and its photo should fill the height of the contained image banner');
        }
      } else if (Math.abs(image.height - (square ? image.width : image.width * 9 / 16)) > 1) {
        throw new Error('Expected a square mobile photo and a 16:9 tablet photo');
      }
      if (host.clientWidth >= 768) {
        const separate = host.lang === 'ar' ? image.right <= panel.left + 1 : panel.right <= image.left + 1;
        if (!separate || Math.abs(image.width - (image.width + panel.width) * .65) > 1) {
          throw new Error('Expected the photo to occupy 65% of the row beside the 35% collection panel');
        }
      } else if (panel.top < image.bottom - 1) {
        throw new Error('The collection image should come first on mobile');
      }
      const label = document.createRange();
      label.selectNodeContents(group);
      const css = getComputedStyle(group);
      const buttonWidth = label.getBoundingClientRect().width + parseFloat(css.paddingLeft) + parseFloat(css.paddingRight) +
        parseFloat(css.borderLeftWidth) + parseFloat(css.borderRightWidth);
      if (Math.abs(group.getBoundingClientRect().width - buttonWidth) > 2) {
        throw new Error('The group purchase button should fit its label and padding');
      }
      // This wide fixture can fill the landscape frame, but a square crop would cut off both points.
      const fit = getComputedStyle(upload).objectFit;
      if (fit !== (square ? 'contain' : 'cover')) throw new Error('Both marked products must stay visible');
      const scale = square ? image.width / upload.naturalWidth : image.height / upload.naturalHeight;
      dots.forEach((dot, index) => {
        const { x, y } = config.points[index];
        const expectedX = image.left + image.width / 2 + (x / 100 - .5) * upload.naturalWidth * scale;
        const expectedY = image.top + image.height / 2 + (y / 100 - .5) * upload.naturalHeight * scale;
        const bounds = dot.getBoundingClientRect();
        if (Math.abs(bounds.left + bounds.width / 2 - expectedX) > 1 || Math.abs(bounds.top + bounds.height / 2 - expectedY) > 1) {
          throw new Error('Each hotspot must stay on its marked product in both languages');
        }
      });
    }
    const [ar, en] = hosts;
    const root = ar.shadowRoot;
    const [first, second] = root.querySelectorAll('.dot');
    first.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch' }));
    await ar.updateComplete;
    if (root.querySelector('.product-card')) throw new Error('Touch hotspots should wait for a tap');
    first.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    await waitFor(() => creamRequested, 'Hovering a dot should open the card and load its product');
    await ar.updateComplete;
    const loading = root.querySelector('.card-content[aria-busy="true"]');
    if (!loading || getComputedStyle(loading).overflowY !== 'hidden' || loading.offsetWidth !== loading.clientWidth) {
      throw new Error('A long picker label should not show a scrollbar while the hover card loads');
    }
    first.dispatchEvent(new MouseEvent('click', { detail: 1 }));
    root.querySelector('.photo').dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
    await ar.updateComplete;
    if (first.ariaExpanded !== 'true') throw new Error('Clicking a hovered dot should keep its product open');
    second.focus();
    second.click();
    await waitFor(() => root.querySelector('.product-name')?.textContent.trim() === serum.name,
      'The newly selected product should open while the first lookup is pending');
    releaseCream({ data: { id: 21, name: 'Cream', price: 10, currency: 'SAR', url: '/cream/p21' } });
    await new Promise(resolve => requestAnimationFrame(resolve));
    await ar.updateComplete;
    const card = root.querySelector('.product-card');
    if (card?.querySelector('.product-name')?.textContent.trim() !== serum.name ||
        card.querySelector('.product-link')?.pathname !== serum.url || !card.querySelector('.price')?.textContent ||
        first.ariaExpanded !== 'false' || second.ariaExpanded !== 'true' ||
        en.shadowRoot.querySelector('.product-card')) {
      throw new Error('Only the newly selected product may fill the active card in its own component');
    }
    if (!inside(card.getBoundingClientRect(), root.querySelector('.image-stage').getBoundingClientRect())) {
      throw new Error('The open product card must fit inside the uploaded image frame');
    }
    card.querySelector('.close').focus();
    card.querySelector('.close').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }));
    await ar.updateComplete;
    if (root.querySelector('.product-card') || root.activeElement !== second || !root.querySelector('.group-action a')) {
      throw new Error('Escape should dismiss the product, restore focus and preserve the group link');
    }
    first.click();
    await ar.updateComplete;
    root.querySelector('.close').click();
    await ar.updateComplete;
    if (root.querySelector('.product-card') || root.activeElement !== first) {
      throw new Error('Closing the card should restore focus to its dot');
    }
    const enRoot = en.shadowRoot;
    const serumDot = enRoot.querySelectorAll('.dot')[1];
    for (const unavailable of [{ ...serum, status: 'hidden' }, null]) {
      serumData = unavailable;
      serumDot.click();
      await waitFor(() => enRoot.querySelector('.card-content[aria-busy="false"]'),
        'The card should finish checking an unavailable product');
      const card = enRoot.querySelector('.product-card');
      if (!card.textContent.includes('Product details are currently unavailable.') || card.querySelector('a')) {
        throw new Error('A hidden or missing product should show its unavailable message without a product link');
      }
      card.querySelector('.close').click();
      await en.updateComplete;
    }
    serumData = serum;
    serumDot.click();
    await waitFor(() => enRoot.querySelector('.product-link')?.pathname === serum.url,
      'Reopening the hotspot after the product becomes available should restore its catalogue link');
    en.config = { ...config, action_url: '/set/p101' };
    await waitFor(() => enRoot.querySelector('.collection-title')?.textContent === longSetName,
      'Changing the collection should load its current price');
    if (en.shadowRoot.querySelector('.collection-prices').childElementCount !== 1) {
      throw new Error('A regular-price collection should show only one price row');
    }
    if (getComputedStyle(enRoot.querySelector('.current-price')).color !== getComputedStyle(enRoot.querySelector('.collection-info')).color) {
      throw new Error('Switching to a regular price should restore the collection text color');
    }
    if (en.clientWidth >= 1024) {
      const image = enRoot.querySelector('img').getBoundingClientRect();
      const panel = enRoot.querySelector('.collection-info').getBoundingClientRect();
      if (panel.height <= bannerHeight || Math.abs(image.height - panel.height) > 1) {
        throw new Error('Long collection details should grow the row and the photo together');
      }
    }
    en.config = { ...config, action_url: '/set/p102' };
    await waitFor(() => retryCount === 1, 'The new group should request its own details');
    en.requestUpdate();
    await en.updateComplete;
    if (retryCount !== 1 || enRoot.querySelector('.current-price')) throw new Error('An unrelated update must not retry a failed group');
    en.config = { ...en.config, action_label: 'View set' };
    await waitFor(() => retryCount === 2, 'Editing settings should retry a failed group');
    en.config = { ...en.config, action_label: 'Shop set' };
    await en.updateComplete;
    releaseGroup({ data: { id: 102, name: 'Recovered set', price: 59, currency: 'SAR', url: '/set/p102' } });
    await waitFor(() => enRoot.querySelector('.collection-title')?.textContent === 'Recovered set', 'The retried group should render');
    if (retryCount !== 2 || !enRoot.querySelector('.current-price')) throw new Error('The in-flight retry should supply the price once');
    en.config = { image: config.image, points: config.points };
    await en.updateComplete;
    const standalonePhoto = enRoot.querySelector('img').getBoundingClientRect();
    if (enRoot.querySelector('.collection-info') || Math.abs(standalonePhoto.height -
        (square ? standalonePhoto.width : standalonePhoto.width * 9 / 16)) > 1) {
      throw new Error('An image-only collection should keep its square or landscape photo proportions');
    }
    ar.config = { ...config, image: null };
    await ar.updateComplete;
    if (root.querySelector('section')) throw new Error('A missing collection photo must omit the section');
    ar.config = config;
    await ar.updateComplete;
    root.querySelector('img').dispatchEvent(new Event('error'));
    await ar.updateComplete;
    if (root.querySelector('section')) throw new Error('A failed collection photo must omit the section');
  } finally {
    hero.remove();
    if (original) sdk.product = original;
    else delete sdk.product;
    hosts.forEach(host => host.remove());
  }
}

async function checkProductFeatures() {
  const { default: ProductFeatures } = await import('../src/components/rihanna-product-features/index.ts');
  const withImage = new ProductFeatures();
  const textOnly = new ProductFeatures();
  const photo = { url: '/assets/previews/rihanna-page-start.webp', alt: 'Product photograph' };
  withImage.config = { image: photo, preset: 'media-start-list',
    features: [{ title: 'First benefit', image: photo }, { title: 'Second benefit' }] };
  textOnly.config = { features: [{ description: 'Independent section' }] };
  document.body.append(withImage, textOnly);
  try {
    await Promise.all([withImage.updateComplete, textOnly.updateComplete]);
    const root = withImage.shadowRoot;
    const image = root.querySelector('figure img');
    if (image?.alt !== photo.alt || getComputedStyle(image).objectFit !== 'cover') {
      throw new Error('Expected a frame-filling product photograph with the merchant’s description');
    }
    if (textOnly.shadowRoot.querySelector('figure') || textOnly.shadowRoot.querySelectorAll('li').length !== 1) {
      throw new Error('Features must render independently without a product photograph');
    }
    const oldThumbnail = root.querySelector('li img');
    const replacement = { url: '/assets/previews/rihanna-page-end.webp', alt: 'Replacement image' };
    withImage.config = { ...withImage.config, image: replacement,
      features: [{ title: 'First benefit', image: replacement }, { title: 'Second benefit' }] };
    await withImage.updateComplete;
    for (const img of [image, oldThumbnail]) img.dispatchEvent(new Event('error'));
    await withImage.updateComplete;
    if (root.querySelector('figure img')?.alt !== replacement.alt || root.querySelector('li img')?.alt !== replacement.alt) {
      throw new Error('A late error from a replaced image must not hide the new photograph or thumbnail');
    }
    root.querySelector('figure img').dispatchEvent(new Event('error'));
    await withImage.updateComplete;
    if (root.querySelector('figure') || root.querySelectorAll('li').length !== 2) {
      throw new Error('A failed product photograph should leave both text callouts visible');
    }
    withImage.config = { image: replacement, features: [{ title: 'Single benefit' }] };
    await withImage.updateComplete;
    const product = root.querySelector('figure').getBoundingClientRect();
    const benefit = root.querySelector('li').getBoundingClientRect();
    if (Math.abs(product.left + product.width / 2 - benefit.left - benefit.width / 2) > 1 ||
        benefit.top < product.bottom - 1) {
      throw new Error('A single centered callout belongs below the centered product image');
    }
    textOnly.config = { features: [{}] };
    await textOnly.updateComplete;
    if (textOnly.shadowRoot.querySelector('section')) throw new Error('Empty feature rows should leave no section');
  } finally {
    withImage.remove();
    textOnly.remove();
  }
}

async function checkHeroLayout() {
  const { default: HeroBanner } = await import('../src/components/rihanna-hero-banner/index.ts');
  const hero = new HeroBanner();
  const first = { title: 'First offer',
    image: { url: '/assets/previews/rihanna-page-end.webp', alt: 'Wide artwork' },
    mobile_image: { url: '/assets/previews/rihanna-page-start.webp', alt: 'Portrait artwork' } };
  hero.style.setProperty('--image-focus', 'right');
  hero.style.setProperty('--hero-image-heading', 'purple');
  hero.config = { slides: [first], content_layout: 'overlay' };
  document.body.append(hero);
  try {
    await hero.updateComplete;
    const root = hero.shadowRoot;
    if (root.querySelector('button')) throw new Error('A single banner should be static');
    const art = root.querySelector('img');
    await art.decode();
    const mobileArtwork = art.currentSrc === new URL(first.mobile_image.url, document.baseURI).href;
    if (art.alt !== (mobileArtwork ? first.mobile_image.alt : first.image.alt)) {
      throw new Error('The image description must identify the displayed artwork');
    }
    if (getComputedStyle(art).objectPosition !== '50% 50%' || getComputedStyle(root.querySelector('h2')).color !== 'rgb(255, 255, 255)') {
      throw new Error('Unrelated host variables should not override banner focus or automatic overlay ink');
    }
    hero.config = { width_mode: 'contained', content_layout: 'separate', autoplay: true,
      slides: [first, { title: 'Short text-only slide' }, { image: '/assets/previews/rihanna-page-start.webp' }] };
    await hero.updateComplete;
    const next = root.querySelector('[data-step="next"]');
    const dots = [...root.querySelectorAll('.page-dot')];
    if (dots.length !== 3) throw new Error('Expected one page button per slide');
    const arrows = root.querySelectorAll('.rb-slider-arrows button');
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
      if (i === 2 && (next.disabled || next.getAttribute('aria-disabled') !== 'true')) {
        throw new Error('The disabled forward arrow should remain focusable on the last slide');
      }
      if (root.querySelector('.slide[inert] img')) throw new Error('An inactive banner loaded its artwork');
      const rect = pagination.getBoundingClientRect();
      if (Math.abs(rect.top - position.top) > 1 || Math.abs(rect.left - position.left) > 1) {
        throw new Error('The hero controls moved between slides');
      }
    }
    hero.config = { slides: [first, { image: '/assets/previews/rihanna-page-start.webp' }] };
    await hero.updateComplete;
    const lastDot = root.querySelectorAll('.page-dot')[1];
    lastDot.focus({ preventScroll: true });
    lastDot.click();
    await hero.updateComplete;
    root.querySelector('[data-hero-viewport] img').dispatchEvent(new Event('error'));
    await hero.updateComplete;
    if (root.querySelector('.pagination') || root.activeElement !== root.querySelector('section')) {
      throw new Error('Removing the focused navigation should return focus to the remaining banner');
    }
  } finally {
    hero.remove();
  }
}
