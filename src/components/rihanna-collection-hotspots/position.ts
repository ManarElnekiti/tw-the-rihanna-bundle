const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

export function positionProductCard(stage: HTMLElement, card: HTMLElement, buttons: NodeListOf<HTMLElement>) {
  const dots = Array.from(buttons, dot => {
    // translate(-50%, -50%) places each hit area around its layout coordinates.
    const x = dot.offsetLeft, y = dot.offsetTop;
    const halfWidth = dot.offsetWidth / 2, halfHeight = dot.offsetHeight / 2;
    return { x, y, left: x - halfWidth, right: x + halfWidth, top: y - halfHeight, bottom: y + halfHeight,
      expanded: dot.getAttribute('aria-expanded') === 'true' };
  });
  const active = dots.find(dot => dot.expanded);
  if (!active) return;

  const inset = parseFloat(getComputedStyle(stage).getPropertyValue('--hotspot-card-inset'));
  const width = card.offsetWidth, height = card.offsetHeight;
  const right = stage.clientWidth - width - inset, bottom = stage.clientHeight - height - inset;
  const { x, y } = active;
  const centeredX = clamp(x - width / 2, inset, right), centeredY = clamp(y - height / 2, inset, bottom);

  // Prefer a clear spot alongside the active dot. A crowded photo can still
  // keep the card inside by using the corner that covers the fewest controls.
  const gap = 8;
  const candidates = [
    { side: 'right', left: active.right + gap, top: centeredY },
    { side: 'left', left: active.left - gap - width, top: centeredY },
    { side: 'above', left: centeredX, top: active.top - gap - height },
    { side: 'below', left: centeredX, top: active.bottom + gap },
    { side: '', left: inset, top: bottom }, { side: '', left: right, top: bottom },
    { side: '', left: inset, top: inset }, { side: '', left: right, top: inset },
  ];
  let best = candidates[candidates.length - 1], lowestScore = Infinity;
  for (const candidate of candidates) {
    const { left, top } = candidate;
    if (left < inset || left > right || top < inset || top > bottom) continue;
    let score = 0;
    for (const dot of dots) {
      if (left < dot.right && left + width > dot.left && top < dot.bottom && top + height > dot.top) {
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
  const cardX = stage.offsetLeft + left, cardY = stage.offsetTop + top;
  card.style.setProperty('--card-x', cardX + 'px');
  card.style.setProperty('--card-y', cardY + 'px');
  if (side) {
    card.dataset.side = side;
    const offset = side === 'left' || side === 'right'
      ? clamp(y - top, 16, height - 16)
      : clamp(x - left, 16, width - 16);
    card.style.setProperty('--pointer-offset', offset + 'px');
  } else {
    delete card.dataset.side;
  }
}
