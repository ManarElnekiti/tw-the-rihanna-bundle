function setStyle(element: HTMLElement, property: string, value: string) {
  if (element.style.getPropertyValue(property) !== value) element.style.setProperty(property, value);
}

// Only one axis overflows with object-fit: cover. Work in percentages of the
// frame along that axis. Undefined means the frame cannot show all the points.
function coverPosition(stage: HTMLElement, coordinates: number[], scale: number, hitInset: number) {
  if (scale === 1 || !coordinates.length) return 50;
  const first = Math.min(...coordinates) * scale, last = Math.max(...coordinates) * scale;
  const spare = 100 - (last - first);
  if (spare < -1e-8) return;

  const overflow = (scale - 1) * 100, center = overflow / 2;
  const centeredMargin = Math.min(first - center, 100 + center - last);
  if (centeredMargin >= hitInset) return 50;
  if (stage.ownerDocument.defaultView?.getComputedStyle(stage).getPropertyValue('--hotspot-reframe').trim() !== '1') {
    return centeredMargin >= 0 ? 50 : undefined;
  }

  // Move only as far as necessary. Where possible leave room for the whole hit target.
  const inset = Math.min(hitInset, Math.max(0, spare) / 2);
  const offset = Math.max(last - 100 + inset, Math.min(center, first - inset));
  return Math.max(0, Math.min(overflow, offset)) / overflow * 100;
}

export function positionImagePoints(stage: HTMLElement) {
  const image = stage.querySelector('img');
  const { width, height } = stage.getBoundingClientRect();
  const ratio = image?.naturalWidth && image.naturalHeight && width && height
    ? (image.naturalWidth / image.naturalHeight) / (width / height) : 1;
  const points = Array.from(stage.querySelectorAll<HTMLElement>('.dot'), dot => ({
    dot, x: parseFloat(dot.style.getPropertyValue('--x')), y: parseFloat(dot.style.getPropertyValue('--y')),
  }));

  const coverX = Math.max(1, ratio), coverY = Math.max(1, 1 / ratio);
  const axis = ratio > 1 ? 'x' : 'y';
  const hitSize = points[0]?.dot.offsetWidth || 0;
  const frameSize = axis === 'x' ? width : height;
  const position = coverPosition(stage, points.map(point => point[axis]), Math.max(coverX, coverY),
    frameSize ? 50 * hitSize / frameSize : 0);
  const contain = position === undefined;
  const scaleX = contain ? Math.min(1, ratio) : coverX;
  const scaleY = contain ? Math.min(1, 1 / ratio) : coverY;
  const originX = axis === 'x' ? position ?? 50 : 50;
  const originY = axis === 'y' ? position ?? 50 : 50;
  setStyle(stage, '--hotspot-fit', contain ? 'contain' : 'cover');
  setStyle(stage, '--hotspot-position-x', originX + '%');
  setStyle(stage, '--hotspot-position-y', originY + '%');
  for (const { dot, x, y } of points) {
    setStyle(dot, '--display-x', (originX + (x - originX) * scaleX) + '%');
    setStyle(dot, '--display-y', (originY + (y - originY) * scaleY) + '%');
  }
}
