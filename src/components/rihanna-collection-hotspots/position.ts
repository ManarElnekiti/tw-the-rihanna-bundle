const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

export function positionProductCard(figure: HTMLElement) {
  const card = figure.querySelector<HTMLElement>('.product-card');
  const stage = figure.querySelector<HTMLElement>('.image-stage');
  const dots = Array.from(figure.querySelectorAll<HTMLElement>('.dot'));
  const active = dots.find(dot => dot.getAttribute('aria-expanded') === 'true');
  // Measure the overlay's natural size even if the last selection needed the footer.
  figure.removeAttribute('data-docked');
  if (!card || !stage || !active) return;

  const style = getComputedStyle(figure);
  const inset = parseFloat(style.getPropertyValue('--hotspot-card-inset'));
  const width = card.offsetWidth, height = card.offsetHeight;
  const right = stage.clientWidth - width - inset, bottom = stage.clientHeight - height - inset;
  // CSS positions the center of each dot at its physical left/top, before its transform.
  const coversDot = (left: number, top: number) => dots.some(dot =>
    left < dot.offsetLeft + dot.offsetWidth / 2 && left + width > dot.offsetLeft - dot.offsetWidth / 2 &&
    top < dot.offsetTop + dot.offsetHeight / 2 && top + height > dot.offsetTop - dot.offsetHeight / 2);

  if (style.getPropertyValue('--hotspot-desktop').trim() !== '1') {
    figure.toggleAttribute('data-docked', bottom < inset || coversDot(inset, bottom));
    return;
  }

  const x = active.offsetLeft, y = active.offsetTop;
  const centeredX = clamp(x - width / 2, inset, right), centeredY = clamp(y - height / 2, inset, bottom);
  const gapX = active.offsetWidth / 2 + 8, gapY = active.offsetHeight / 2 + 8;
  const candidates = [
    { side: 'right', left: x + gapX, top: centeredY },
    { side: 'left', left: x - gapX - width, top: centeredY },
    { side: 'above', left: centeredX, top: y - gapY - height },
    { side: 'below', left: centeredX, top: y + gapY },
  ];
  const position = candidates.find(({ left, top }) =>
    left >= inset && left <= right && top >= inset && top <= bottom && !coversDot(left, top));
  if (!position) {
    figure.setAttribute('data-docked', '');
    return;
  }

  const { side, left, top } = position;
  card.dataset.side = side;
  card.style.setProperty('--card-x', (stage.offsetLeft + left) + 'px');
  card.style.setProperty('--card-y', (stage.offsetTop + top) + 'px');
  // Keep the pointer out of the card's rounded corners at the photo edges.
  card.style.setProperty('--pointer-x', clamp(x - left, 16, width - 16) + 'px');
  card.style.setProperty('--pointer-y', clamp(y - top, 16, height - 16) + 'px');
}
