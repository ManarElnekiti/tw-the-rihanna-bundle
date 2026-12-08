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
      const product = id => ({
        id, name: 'Daily conditioner ' + id, url: '/products/p' + id, currency: 'SAR', price: id === 1 ? null : 95,
        is_on_sale: id === 2, sale_price: id === 2 ? 75 : null, regular_price: id === 2 ? 95 : null,
        rating: id === 4 ? { stars: 4.5, count: 10 } : undefined,
      });
      sdk.product = { async getDetails(id) {
        if (id === 98) return delayed;
        if (id === 99) throw new Error('Unavailable');
        if (id === 97) return { data: { ...product(id), url: 'javascript:void(0)' } };
        return { data: product(id) };
      } };
      const config = products => ({ attribute_1: 'Capacity', products });
      host.config = config([{ product: 98, value_1: 'Old' }, { product: 99 }]);
      document.body.append(host);
      try {
        await host.updateComplete;
        await frame();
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
      } finally {
        host.remove();
      }
    }
  } finally {
    sdk.product = original;
  }
}
