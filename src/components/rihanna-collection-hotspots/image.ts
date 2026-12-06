function setStyle(element: HTMLElement, property: string, value: string) {
  if (element.style.getPropertyValue(property) !== value) element.style.setProperty(property, value);
}

export function positionImagePoints(stage: HTMLElement) {
  const image = stage.querySelector('img');
  const { width, height } = stage.getBoundingClientRect();
  const ratio = image?.naturalWidth && image.naturalHeight && width && height
    ? (image.naturalWidth / image.naturalHeight) / (width / height) : 1;
  const points = Array.from(stage.querySelectorAll<HTMLElement>('.dot'), dot => ({
    dot, x: parseFloat(dot.style.getPropertyValue('--x')), y: parseFloat(dot.style.getPropertyValue('--y')),
  }));

  // Object-fit scales around the image center. Preserve the whole photo when
  // the normal centered cover crop would cut off a marked product.
  const coverX = Math.max(1, ratio), coverY = Math.max(1, 1 / ratio);
  const cropped = points.some(({ x, y }) => Math.abs((x - 50) * coverX) > 50 || Math.abs((y - 50) * coverY) > 50);
  const scaleX = cropped ? Math.min(1, ratio) : coverX;
  const scaleY = cropped ? Math.min(1, 1 / ratio) : coverY;
  setStyle(stage, '--hotspot-fit', cropped ? 'contain' : 'cover');
  for (const { dot, x, y } of points) {
    setStyle(dot, '--display-x', (50 + (x - 50) * scaleX) + '%');
    setStyle(dot, '--display-y', (50 + (y - 50) * scaleY) + '%');
  }
}
