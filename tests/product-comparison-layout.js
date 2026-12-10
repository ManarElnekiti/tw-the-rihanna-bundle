export async function checkProductComparison() {
  const { default: ProductComparison } = await import('../src/components/rihanna-product-comparison/index.ts');
  const sdk = window.Salla;
  const original = sdk.product;
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  try {
    for (const lang of ['ar', 'en']) {
      const host = new ProductComparison();
      host.lang = lang;
      const pageWidth = document.documentElement.scrollWidth;
      let releaseOldRequest;
      const delayed = new Promise(resolve => { releaseOldRequest = resolve; });
      const requests = new Map();
      let availableOnRetry = false;
      const product = id => ({
        id, name: 'Daily conditioner ' + id, url: '/products/p' + id, currency: 'SAR', price: id === 1 ? null : 95,
        is_on_sale: id === 2, sale_price: id === 2 ? 75 : null, regular_price: id === 2 ? 95 : null,
        image: id === 4 ? { url: '/assets/previews/rihanna-page-end.webp' } : undefined,
        rating: id === 4 ? { stars: 4.5, count: 10 } : undefined,
      });
      sdk.product = { async getDetails(id) {
        requests.set(id, (requests.get(id) ?? 0) + 1);
        if (id === 98) return delayed;
        if (id === 99 && !availableOnRetry) throw new Error('Unavailable');
        if (id === 97) return { data: { ...product(id), url: 'javascript:void(0)' } };
        return { data: product(id) };
      } };
      const config = products => ({ attribute_count: '1', attribute_1: 'Capacity', products });
      host.config = config([{ product: 98, value_1: 'Old' }, { product: 99 }, { product: 2 }]);
      document.body.append(host);
      try {
        await host.updateComplete;
        await frame();
        if (host.shadowRoot.querySelector('table') || requests.get(99) !== 1) {
          throw new Error('An unavailable selection should wait for a settings change before retrying');
        }
        availableOnRetry = true;
        host.config = { ...host.config, title: 'Updated comparison' };
        await host.updateComplete;
        await frame();
        const recovered = [...host.shadowRoot.querySelectorAll('thead a')].map(link => link.pathname);
        if (recovered.join() !== '/products/p99,/products/p2' || requests.get(99) !== 2 ||
            requests.get(98) !== 1 || requests.get(2) !== 1) {
          throw new Error('Editing settings should retry only failed product requests and display recovered products');
        }
        availableOnRetry = false;
        host.config = config([4, 3, 2, 1].map(id => ({ product: id, value_1: id === 2 ? '' : id + ' ml' })));
        await host.updateComplete;
        await frame();
        releaseOldRequest({ data: product(98) });
        await frame();
        const table = host.shadowRoot.querySelector('table');
        const scroll = table?.parentElement;
        const links = [...(table?.querySelectorAll('thead th[scope="col"] a') ?? [])];
        if (links.map(link => link.pathname).join() !== '/products/p4,/products/p3,/products/p2,/products/p1') {
          throw new Error('Late catalogue responses should preserve the current order and destinations');
        }
        const actions = [...table.tFoot.querySelectorAll('a')];
        const view = lang === 'ar' ? 'عرض المنتج' : 'View product';
        if (actions.length !== links.length || actions.some((action, i) =>
          action.href !== links[i].href || action.textContent.trim() !== view ||
          !action.getAttribute('aria-label')?.includes(links[i].textContent.trim()))) {
          throw new Error('Each product needs its own localized footer button and accessible product name');
        }
        const capacity = [...table.tBodies[0].rows].find(row => row.cells[0].textContent.trim() === 'Capacity');
        const cellText = cell => (cell.querySelector('[aria-hidden="true"]') ?? cell).textContent.trim();
        if (capacity?.cells[0].scope !== 'row' ||
            [...capacity.cells].slice(1).map(cellText).join() !== '4 ml,3 ml,—,1 ml') {
          throw new Error('Each product needs its own attribute cell, including a placeholder for an empty value');
        }
        if (host.clientWidth < 768) {
          scroll.focus({ preventScroll: true });
          if (document.documentElement.scrollWidth > pageWidth + 1 || scroll.scrollWidth <= scroll.clientWidth ||
              host.shadowRoot.activeElement !== scroll ||
              scroll.getBoundingClientRect().width > host.clientWidth + 1) {
            throw new Error('The mobile table should scroll within its own focusable viewport');
          }
          const rowHeader = capacity.cells[0];
          const firstLeft = rowHeader.getBoundingClientRect().left;
          scroll.scrollTo({ left: lang === 'ar' ? -scroll.scrollWidth : scroll.scrollWidth, behavior: 'instant' });
          await frame();
          const last = links.at(-1).getBoundingClientRect();
          const area = scroll.getBoundingClientRect();
          if (Math.abs(scroll.scrollLeft) < 1 || Math.abs(rowHeader.getBoundingClientRect().left - firstLeft) > 1 ||
              last.left < area.left - 1 || last.right > area.right + 1) {
            throw new Error('The last product should be reachable while the row label stays in place');
          }
          scroll.scrollTo({ left: 0, behavior: 'instant' });
          for (const link of [...links, ...actions]) {
            link.focus({ focusVisible: true });
            await frame();
            const cell = link.getBoundingClientRect();
            const sticky = rowHeader.getBoundingClientRect();
            const port = scroll.getBoundingClientRect();
            const left = lang === 'ar' ? port.left : sticky.right;
            const right = lang === 'ar' ? sticky.left : port.right;
            if (host.shadowRoot.activeElement !== link || cell.left < left - 2 || cell.right > right + 2) {
              throw new Error('Focused product links should be fully visible beside the sticky labels');
            }
          }
        } else if (host.clientWidth >= 1100 && scroll.scrollWidth > scroll.clientWidth + 1) {
          throw new Error('Four comparison columns should fit together on desktop');
        }
        host.config = config([{ product: 1 }, { product: 97 }, { product: 2 }]);
        await host.updateComplete;
        await frame();
        const remaining = [...host.shadowRoot.querySelectorAll('thead a')];
        if (remaining.length !== 2 || remaining[0] !== links[3] || remaining[1] !== links[2]) {
          throw new Error('Reordering should retain each product link and exclude invalid destinations');
        }
        const remainingActions = [...table.tFoot.querySelectorAll('a')];
        if (remainingActions.length !== 2 || remainingActions[0] !== actions[3] || remainingActions[1] !== actions[2]) {
          throw new Error('Footer buttons should move with their products and skip unavailable destinations');
        }
        host.config = config([{ product: 1 }, { product: 99 }]);
        await host.updateComplete;
        await frame();
        if (host.shadowRoot.querySelector('table')) throw new Error('A single available product cannot form a comparison');
        await checkVisualPresets(host, lang, frame);
      } finally {
        host.remove();
      }
    }
  } finally {
    sdk.product = original;
  }
}

async function checkVisualPresets(host, lang, frame) {
  const { default: Testimonials } = await import('../src/components/rihanna-testimonials/index.ts');
  const reference = new Testimonials();
  const products = [
    { product: 4, value_1: '250 ml', value_10: 'Daily' },
    { product: 2, value_10: 'After washing and thoroughly conditioning the hair' },
    { product: 1, value_1: '30 ml' },
  ];
  const settings = { products, attribute_count: '10', attribute_1: 'Capacity', attribute_10: 'Application', featured_product: [{ value: 2 }] };
  const root = host.shadowRoot;
  const previousTheme = document.documentElement.dataset.theme;
  const pageWidth = document.documentElement.scrollWidth;
  const rect = node => node.getBoundingClientRect();
  const view = lang === 'ar' ? 'عرض المنتج' : 'View product';
  try {
    for (const layout of ['editorial', 'cards']) {
      host.config = { ...settings, layout };
      await host.updateComplete;
      await frame();
      const section = root.querySelector('section');
      const region = section.querySelector('[role="region"]');
      const headers = [...section.querySelectorAll(layout === 'cards' ? '.card-header' : 'th[scope="col"]:has(.product-link)')];
      const actions = [...section.querySelectorAll('.action')];
      if (section.querySelector('.comparison').dataset.layout !== layout || headers.length !== products.length ||
          actions.length !== products.length || actions.some((action, index) => {
            const title = headers[index].querySelector('.product-name').textContent.trim();
            return action.pathname !== '/products/p' + products[index].product ||
              !action.getAttribute('aria-label')?.includes(view) || !action.getAttribute('aria-label')?.includes(title);
          })) throw new Error(layout + ' must keep product order, destinations and localized actions');

      const stacked = ['img', '.product-name', '.price', '.rating'].map(selector => rect(headers[0].querySelector(selector)));
      if (stacked.some((item, index) => !item.height || (index && item.top < stacked[index - 1].bottom - 2)) ||
          !headers[1].querySelector('.photo-placeholder') || !headers[1].querySelector('s.regular')) {
        throw new Error(layout + ' must stack the photograph, title, price and rating, and handle sales and missing photos');
      }

      let lightSurface;
      for (const mode of ['light', 'dark']) {
        document.documentElement.dataset.theme = mode;
        await frame();
        const surface = getComputedStyle(section).backgroundColor;
        if (section.dataset.mode !== mode || surface === lightSurface) throw new Error(layout + ' must follow storefront color mode');
        lightSurface = surface;
      }

      if (layout === 'editorial') {
        const rows = [...section.querySelectorAll('tbody tr')];
        if (rows.map(row => row.cells[0].textContent.trim()).join() !== 'Capacity,Application' ||
            rows[0].cells[1].textContent.trim() !== '250 ml' || !rows[0].cells[2].textContent.includes('—') ||
            getComputedStyle(rows[0].cells[1]).backgroundColor === getComputedStyle(rows[1].cells[1]).backgroundColor ||
            parseFloat(getComputedStyle(rows[0].cells[1]).borderInlineEndWidth) > 0) {
          throw new Error('The visual table should group specifications into alternating bands with aligned values');
        }
      } else {
        const cards = [...section.querySelectorAll('.compare-card')];
        if (cards.some(card => [...card.querySelectorAll('dt')].map(dt => dt.textContent.trim()).join() !== 'Capacity,Application') ||
            cards[0].querySelector('dd').textContent.trim() !== '250 ml' || !cards[1].querySelector('dd').textContent.includes('—') ||
            Math.abs(rect(actions[0]).bottom - rect(actions[1]).bottom) > 2) {
          throw new Error('Cards should repeat the labels, preserve empty values and align their buttons');
        }
        const image = headers[0].querySelector('img');
        const photo = rect(image.parentElement);
        if (getComputedStyle(image).objectFit !== 'cover' || Math.abs(stacked[0].width - photo.width) > 1 ||
            Math.abs(stacked[0].height - photo.height) > 1 || Math.abs(photo.width - rect(cards[0]).width) > 3) {
          throw new Error('Card photographs should fill the media area edge to edge');
        }
        const featured = section.querySelector('[data-featured]');
        if (featured !== cards[1] || getComputedStyle(cards[0]).borderColor === getComputedStyle(featured).borderColor) {
          throw new Error('Only the selected product card should receive the highlighted treatment');
        }
      }

      if (host.clientWidth < 768) {
        const port = rect(region);
        const sticky = layout === 'editorial' ? section.querySelector('tbody th') : null;
        const pin = sticky && rect(sticky).left;
        const second = rect(layout === 'cards' ? headers[1].parentElement : headers[1]);
        const peek = Math.min(port.right, second.right) - Math.max(port.left, second.left);
        if (document.documentElement.scrollWidth > pageWidth + 1) {
          throw new Error(layout + ' must contain horizontal overflow in ' + lang);
        }
        if (region.tabIndex !== 0 || region.scrollWidth <= region.clientWidth || peek < 3 || peek >= second.width / 2) {
          throw new Error(layout + ' must show a glimpse of the next product inside its focusable scroll region');
        }
        if (layout === 'cards' && Math.abs(peek - second.width / 4) > 1) {
          throw new Error('Mobile cards must reveal one quarter of the next card');
        }
        region.scrollTo({ left: lang === 'ar' ? -region.scrollWidth : region.scrollWidth, behavior: 'instant' });
        await frame();
        const last = rect(actions.at(-1));
        if (!region.scrollLeft || last.left < port.left - 1 || last.right > port.right + 1 ||
            (sticky && Math.abs(rect(sticky).left - pin) > 1)) {
          throw new Error(layout + ' must reach the last product and keep any shared row labels pinned');
        }
      }
    }
    host.config = { ...settings, layout: 'cards', products: [products[1], products[0]] };
    await host.updateComplete;
    if (root.querySelector('.compare-card') !== root.querySelector('[data-featured]')) {
      throw new Error('The highlighted product must survive reordering');
    }
    host.config = { layout: 'cards', products: settings.products };
    await host.updateComplete;
    await frame();
    if (root.querySelector('dl, [data-featured]') || root.querySelectorAll('.card-footer a').length !== products.length) {
      throw new Error('Cards without specifications or a featured selection must keep their product actions');
    }
    document.body.append(reference);
    await checkPresentationSettings(host, settings, frame, reference);
  } finally {
    reference.remove();
    if (previousTheme === undefined) delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = previousTheme;
  }
}

// Resolve color-mix() and transparent table cells to the actual sRGB paint.
const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
function paintAt(node) {
  const layers = [];
  for (let element = node; element; element = element.parentElement) {
    layers.push(getComputedStyle(element).backgroundColor);
  }
  pixel.clearRect(0, 0, 1, 1);
  for (const color of layers.reverse()) {
    pixel.fillStyle = color;
    pixel.fillRect(0, 0, 1, 1);
  }
  return Array.from(pixel.getImageData(0, 0, 1, 1).data).slice(0, 3);
}

function luminance(rgb) {
  return rgb.reduce((sum, channel, index) => {
    const value = channel / 255;
    const linear = value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
    return sum + linear * [.2126, .7152, .0722][index];
  }, .05);
}

function contrastAt(element) {
  const background = luminance(paintAt(element));
  pixel.fillStyle = getComputedStyle(element).color;
  pixel.fillRect(0, 0, 1, 1);
  const ink = luminance(Array.from(pixel.getImageData(0, 0, 1, 1).data).slice(0, 3));
  return Math.max(ink, background) / Math.min(ink, background);
}

function checkEditorialBackgrounds(section, referenceSection) {
  const table = section.querySelector('table');
  const frames = [table, table.parentElement, table.closest('.table-panel')].filter(Boolean);
  for (const element of frames) {
    const style = getComputedStyle(element);
    if (style.backgroundColor !== 'rgba(0, 0, 0, 0)' || style.boxShadow !== 'none' ||
        getComputedStyle(element, '::after').boxShadow !== 'none' ||
        ['Top', 'Bottom', 'Left', 'Right'].some(side => parseFloat(style['border' + side + 'Width']) > 0)) {
      throw new Error('The editorial table must have a transparent, frameless viewport');
    }
  }
  const colors = section.dataset.mode === 'dark'
    ? { row: [43, 51], label: [50, 58] }
    : { row: [248, 241], label: [242, 235] };
  const grey = channel => [channel, channel, channel].join();
  const check = (selector, expected) => {
    const cells = table.querySelectorAll(selector);
    if (!cells.length || Array.from(cells).some(cell => paintAt(cell).join() !== expected)) {
      throw new Error(`The editorial background for ${selector} should match ${expected}`);
    }
  };
  check('thead th', paintAt(referenceSection).join());
  check('tfoot td', grey(colors.row[0]));
  check('tfoot th', grey(colors.label[0]));
  check('.photo', grey(colors.label[0]));
  for (const [index, parity] of ['odd', 'even'].entries()) {
    check(`tbody tr:nth-child(${parity}) td`, grey(colors.row[index]));
    check(`tbody tr:nth-child(${parity}) th`, grey(colors.label[index]));
  }
}

function checkEditorialActions(table) {
  const footer = table.tFoot.rows[0];
  const lastSpec = Array.from(table.tBodies[0].rows).at(-1);
  const start = getComputedStyle(footer.cells[0]);
  const end = getComputedStyle(footer.cells[footer.cells.length - 1]);
  if (parseFloat(start.borderEndStartRadius) <= 0 || parseFloat(end.borderEndEndRadius) <= 0 ||
      (!lastSpec && (parseFloat(start.borderStartStartRadius) <= 0 || parseFloat(end.borderStartEndRadius) <= 0)) ||
      (lastSpec && (parseFloat(getComputedStyle(lastSpec.cells[0]).borderEndStartRadius) > 0 ||
        parseFloat(getComputedStyle(lastSpec.cells[lastSpec.cells.length - 1]).borderEndEndRadius) > 0 ||
        Math.abs(lastSpec.getBoundingClientRect().bottom - footer.getBoundingClientRect().top) > 1))) {
    throw new Error('The shaded comparison block should end at the button row');
  }
  for (const cell of footer.querySelectorAll('td')) {
    const action = cell.querySelector('.action');
    const header = table.tHead.rows[0].cells[cell.cellIndex];
    const column = header.getBoundingClientRect();
    const bounds = cell.getBoundingClientRect();
    const button = action?.getBoundingClientRect();
    if (!button || action.href !== header.querySelector('a')?.href ||
        Math.abs(bounds.left - column.left) > 1 || Math.abs(bounds.right - column.right) > 1 ||
        button.left < bounds.left - 1 || button.right > bounds.right + 1 ||
        button.top < bounds.top - 1 || button.bottom > bounds.bottom + 1) {
      throw new Error('Each footer button should fit inside its matching product column');
    }
  }
}

function checkTableColumns(region, productCount, hasLabels, lang) {
  const table = region.querySelector('table');
  const firstHeader = table.tHead.rows[0].cells[0];
  const expected = productCount + Number(hasLabels);
  if (region.hasAttribute('data-row-labels') !== hasLabels || table.querySelectorAll('thead a').length !== productCount ||
      Array.from(table.rows).some(row => row.cells.length !== expected)) {
    throw new Error('Only populated, titled comparison rows should reserve a label column');
  }
  if (hasLabels) {
    if (getComputedStyle(firstHeader).position !== 'sticky' || !table.querySelector('tbody th[scope="row"]')) {
      throw new Error('A mix of titled and untitled rows must keep a shared sticky label column');
    }
    return;
  }
  const tableWidth = table.getBoundingClientRect().width;
  if (table.querySelector('.label-column, tbody th') || firstHeader.scope !== 'col' ||
      getComputedStyle(firstHeader).position === 'sticky' || parseFloat(getComputedStyle(region).scrollPaddingInlineStart) > 0 ||
      Math.abs(firstHeader.getBoundingClientRect().width - tableWidth / productCount) > 1) {
    throw new Error('Untitled columns must divide the entire table width without a pinned product or a leftover gutter');
  }
  for (const row of table.tBodies[0].rows) {
    if (Array.from(row.cells).some(cell => !cell.querySelector('.sr-only')?.textContent.trim())) {
      throw new Error('Each value in an untitled table must retain an accessible row description');
    }
  }
  if (region.scrollWidth > region.clientWidth + 1) {
    region.scrollTo({ left: lang === 'ar' ? -region.scrollWidth : region.scrollWidth, behavior: 'instant' });
    const last = table.tHead.rows[0].cells[productCount - 1].getBoundingClientRect();
    const bounds = region.getBoundingClientRect();
    if (Math.abs(region.scrollLeft) < 1 || last.left < bounds.left - 1 || last.right > bounds.right + 1) {
      throw new Error('The final untitled product column must remain reachable by scrolling');
    }
    region.scrollTo({ left: 0, behavior: 'instant' });
  }
}

async function checkPresentationSettings(host, settings, frame, reference) {
  const root = host.shadowRoot;
  const accessibleName = element => element.getAttribute('aria-label')?.trim() ||
    root.getElementById(element.getAttribute('aria-labelledby'))?.textContent.trim();
  const custom = { ...settings, section_color_mode: 'custom', section_link_color: '#71265b',
    center_title: true, title: 'Compare these products', attribute_1: '' };

  for (const layout of ['classic', 'editorial', 'cards']) {
    host.config = { ...custom, layout, section_button_style: 'filled', attribute_count: '1' };
    await host.updateComplete;
    const section = root.querySelector('section');
    const title = section.querySelector('h2');
    const region = section.querySelector('[role="region"]');
    if (title?.textContent !== custom.title || getComputedStyle(title).textAlign !== 'center' ||
        !region.textContent.includes('250 ml') || region.textContent.includes('After washing')) {
      throw new Error(layout + ' should center the heading and show values without a comparison label');
    }
    if ([...root.querySelectorAll('.action')].some(button => getComputedStyle(button).backgroundColor !== 'rgb(113, 38, 91)')) {
      throw new Error(layout + ' should honor a previously saved custom link color on its buttons');
    }
    if (layout === 'cards') {
      const alignmentConfig = { ...custom, layout };
      for (const center of [undefined, true, false]) {
        host.config = { ...alignmentConfig, center_card_values: center };
        await host.updateComplete;
        const card = region.querySelector('article');
        const [plain, labeled] = card.querySelectorAll('dd');
        const label = labeled.previousElementSibling;
        const hiddenLabel = plain.previousElementSibling;
        if (hiddenLabel.getBoundingClientRect().width > 1 || !hiddenLabel.textContent.trim()) {
          throw new Error('An untitled item should keep its accessible label visually hidden');
        }
        if (center) {
          const cardBounds = card.getBoundingClientRect();
          for (const part of [plain, label, labeled]) {
            const range = document.createRange();
            range.selectNodeContents(part);
            const text = range.getBoundingClientRect();
            if (Math.abs(text.left + text.width / 2 - cardBounds.left - cardBounds.width / 2) > 1) {
              throw new Error('Comparison item titles and values should sit at the card center');
            }
          }
          if (label.getBoundingClientRect().bottom > labeled.getBoundingClientRect().top + 1) {
            throw new Error('A centered value should sit below its label');
          }
        } else if (getComputedStyle(label).textAlign === 'center' ||
            getComputedStyle(plain).textAlign !== 'start' || getComputedStyle(labeled).textAlign !== 'end') {
          throw new Error('Default and disabled value alignment should follow the storefront direction');
        }
      }
    } else {
      host.config = { ...host.config, attribute_count: '10', center_card_values: true };
      await host.updateComplete;
      if (getComputedStyle(region.querySelector('tbody th')).textAlign !== 'start') {
        throw new Error('The card alignment setting should preserve table row labels at the reading edge');
      }
    }
    const link = root.querySelector('.product-link');
    link.focus({ focusVisible: true });
    if ([link, link.querySelector('.product-name')].some(part => getComputedStyle(part).textDecorationLine !== 'none')) {
      throw new Error(layout + ' product links should stay free of underlines with keyboard focus');
    }
    link.blur();
    for (const count of [0, 10, 1]) {
      host.config = { ...custom, layout, title: '', attribute_count: String(count) };
      await host.updateComplete;
      if (layout !== 'cards') checkTableColumns(region, settings.products.length, count === 10, host.lang);
      if (layout === 'editorial') checkEditorialActions(region.querySelector('table'));
      const heading = section.querySelector('h2');
      const hasValue = region.textContent.includes('250 ml');
      if ((heading && heading.getBoundingClientRect().height > 1) || !accessibleName(region) ||
          (layout !== 'cards' && !accessibleName(region.querySelector('table'))) ||
          hasValue !== (count > 0) || region.textContent.includes('After washing') !== (count === 10)) {
        throw new Error(layout + ' must support a hidden heading and preserve values when changing the comparison count');
      }
    }
    for (const mode of ['light', 'dark']) {
      document.documentElement.dataset.theme = mode;
      await frame();
      for (const background of [undefined, '#675452', '#666666']) {
        const design = { section_color_mode: background ? 'custom' : 'auto', section_light_background: background,
          section_button_color: '#71265b' };
        host.config = { ...custom, ...design, layout };
        reference.config = { ...design, testimonials: [{ name: 'Sara', quote: 'Easy to use' }] };
        await Promise.all([host.updateComplete, reference.updateComplete]);
        const referenceSection = reference.shadowRoot.querySelector('section');
        const referenceCard = reference.shadowRoot.querySelector('.card');
        const sharedPanel = getComputedStyle(referenceCard);
        const sectionColor = paintAt(referenceSection).join();
        const panelColor = paintAt(referenceCard).join();
        if (paintAt(section).join() !== sectionColor) {
          throw new Error(`${layout} must use its section background in ${mode} mode (${background ?? 'store'})`);
        }
        if (layout === 'editorial') {
          checkEditorialBackgrounds(section, referenceSection);
          if (!background) {
            const store = document.documentElement.style;
            const previous = store.getPropertyValue('--color-primary');
            const before = section.style.getPropertyValue('--rb-accent');
            try {
              store.setProperty('--color-primary', '#7946b6');
              await frame();
              if (section.style.getPropertyValue('--rb-accent') === before) {
                throw new Error('The editorial comparison must receive the changed store accent');
              }
              checkEditorialBackgrounds(section, referenceSection);
            } finally {
              if (previous) store.setProperty('--color-primary', previous);
              else store.removeProperty('--color-primary');
              await frame();
            }
          }
        } else {
          const panels = section.querySelectorAll(layout === 'cards' ? '.compare-card' : '.table-panel');
          if (panels.length !== (layout === 'cards' ? settings.products.length : 1)) {
            throw new Error(layout + ' should frame each independent comparison panel');
          }
          for (const panel of panels) {
            const style = getComputedStyle(panel);
            const shadow = getComputedStyle(panel, '::after').boxShadow;
            if (paintAt(panel).join() !== panelColor || paintAt(panel.querySelector('.product-name')).join() !== panelColor ||
                style.borderTopStyle !== sharedPanel.borderTopStyle || style.borderTopWidth !== sharedPanel.borderTopWidth ||
                style.borderTopLeftRadius !== sharedPanel.borderTopLeftRadius ||
                (!panel.hasAttribute('data-featured') && style.borderTopColor !== sharedPanel.borderTopColor) ||
                shadow !== sharedPanel.boxShadow) {
              throw new Error(`${layout} must keep its panel color, rounded border and inset shadow in ${mode} mode`);
            }
          }
        }
        const elements = layout === 'cards' ? 'h2, article .product-name, article dt, article dd'
          : 'h2, thead .product-name, tbody th, tbody td';
        for (const value of section.querySelectorAll(elements)) {
          const ratio = contrastAt(value);
          if (ratio < 4.5) {
            throw new Error(`${layout} ${value.tagName} contrast was ${ratio.toFixed(3)}:1 in ${mode} mode (${background ?? 'store'})`);
          }
        }
      }
      for (const style of ['filled', 'outlined']) {
        host.config = { ...custom, layout, section_button_style: style, section_button_color: '#28665b' };
        await host.updateComplete;
        for (const button of section.querySelectorAll('.action')) {
          const paint = getComputedStyle(button);
          const panel = button.closest('article, .table-scroll');
          const expected = style === 'filled' ? '40,102,91' : paintAt(panel).join();
          if (paintAt(button).join() !== expected || contrastAt(button) < 4.5 ||
              (style === 'outlined' && paint.borderTopColor !== paint.color) ||
              parseFloat(paint.borderTopLeftRadius) < button.getBoundingClientRect().height / 2) {
            throw new Error(`${layout} must use pill-shaped ${style} buttons with the selected colors in ${mode} mode`);
          }
        }
      }
    }
  }
}
