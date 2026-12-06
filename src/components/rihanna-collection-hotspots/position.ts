const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

export function positionProductCard(figure: HTMLElement) {
  const card = figure.querySelector<HTMLElement>('.product-card');
  const stage = figure.querySelector<HTMLElement>('.image-stage');
  if (!card || !stage) return;
  const dots = Array.from(stage.querySelectorAll<HTMLElement>('.dot'));
  const active = dots.find(dot => dot.getAttribute('aria-expanded') === 'true');
  if (!active) return;

  const inset = parseFloat(getComputedStyle(figure).getPropertyValue('--hotspot-card-inset'));
  const width = card.offsetWidth, height = card.offsetHeight;
  const right = stage.clientWidth - width - inset, bottom = stage.clientHeight - height - inset;
  const x = active.offsetLeft, y = active.offsetTop;
  const centeredX = clamp(x - width / 2, inset, right), centeredY = clamp(y - height / 2, inset, bottom);
  const gapX = active.offsetWidth / 2 + 8, gapY = active.offsetHeight / 2 + 8;

  // Prefer a clear spot alongside the active dot. A crowded photo can still
  // keep the card inside by using the corner that covers the fewest controls.
  const candidates = [
    { side: 'right', left: x + gapX, top: centeredY },
    { side: 'left', left: x - gapX - width, top: centeredY },
    { side: 'above', left: centeredX, top: y - gapY - height },
    { side: 'below', left: centeredX, top: y + gapY },
    { side: '', left: inset, top: bottom }, { side: '', left: right, top: bottom },
    { side: '', left: inset, top: inset }, { side: '', left: right, top: inset },
  ];
  let best = candidates[candidates.length - 1], lowestScore = Infinity;
  for (const candidate of candidates) {
    const { left, top } = candidate;
    if (left < inset || left > right || top < inset || top > bottom) continue;
    let score = 0;
    for (const dot of dots) {
      if (left < dot.offsetLeft + dot.offsetWidth / 2 && left + width > dot.offsetLeft - dot.offsetWidth / 2 &&
          top < dot.offsetTop + dot.offsetHeight / 2 && top + height > dot.offsetTop - dot.offsetHeight / 2) {
        score += dot === active ? dots.length : 1;
      }
    }
    if (score < lowestScore) {
      best = candidate;
      lowestScore = score;
      if (!score) break;
    }
  }

  const { side, left, top } = best;
  card.style.setProperty('--card-x', (stage.offsetLeft + left) + 'px');
  card.style.setProperty('--card-y', (stage.offsetTop + top) + 'px');
  if (side) {
    card.dataset.side = side;
    card.style.setProperty('--pointer-x', clamp(x - left, 16, width - 16) + 'px');
    card.style.setProperty('--pointer-y', clamp(y - top, 16, height - 16) + 'px');
  } else {
    delete card.dataset.side;
  }
}
