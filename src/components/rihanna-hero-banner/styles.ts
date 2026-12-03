import { css } from 'lit';

export const heroStyles = css`
  :host { container-type: inline-size; }
  section { padding: 0; }
  .hero {
    --gutter: clamp(1.25rem, 5cqi, 5rem);
    --content-start: max(var(--gutter), calc((100% - 84rem) / 2));
    --copy-width: min(39%, 38rem);
    position: relative;
  }
  /* All slides size this track so the controls stay still as long copy wraps. */
  .slides { display: grid; grid-template-columns: minmax(0, 1fr); }
  .slide {
    grid-area: 1 / 1; min-inline-size: 0; position: relative; isolation: isolate;
    display: grid; align-items: center;
    min-block-size: clamp(23rem, 44cqi, 42rem);
    overflow: clip; background: var(--rb-surface);
  }
  .slide[inert] { visibility: hidden; }
  [data-hero-carousel] [data-hero-viewport] { touch-action: pan-y pinch-zoom; }
  .hero:focus-visible { outline: 2px solid var(--rb-outline); outline-offset: -3px; }
  .media { position: absolute; inset: 0; display: block; }
  .media img { display: block; inline-size: 100%; block-size: 100%; object-fit: cover; }
  .slide:has(.copy) .media {
    inset-inline-start: calc(var(--content-start) + var(--copy-width));
    mask-image: linear-gradient(var(--fade-angle, 90deg), transparent, black min(10cqi, 9rem));
  }
  [dir="rtl"] .media { --fade-angle: 270deg; }
  .copy {
    position: relative; display: grid; justify-items: start; gap: clamp(.75rem, 1.6cqi, 1.5rem);
    inline-size: var(--copy-width); min-inline-size: 0; margin-inline-start: var(--content-start);
    padding-block: clamp(3.25rem, 7cqi, 7rem);
    text-align: start; overflow-wrap: anywhere;
  }
  .slide:not(:has(.media)) { min-block-size: clamp(14rem, 28cqi, 28rem); }
  .slide:not(:has(.media)) .copy { inline-size: min(calc(100% - 2 * var(--gutter)), 52rem); }
  .copy h2 {
    margin: 0; color: var(--rb-heading); font-size: clamp(2rem, 4.65cqi, 4.75rem);
    font-weight: 750; line-height: 1.18; text-wrap: balance;
  }
  [lang="ar"] .copy h2 { line-height: 1.35; }
  .copy p {
    max-inline-size: 55ch; margin: 0; color: var(--rb-copy);
    font-size: clamp(1rem, 1.3cqi, 1.1875rem); line-height: 1.75;
  }
  .copy .action { margin-block-start: .375rem; white-space: normal; }
  .hero:has(.controls) .slide:not(:has(.media)) .copy {
    padding-block-end: clamp(5rem, 8cqi, 8rem);
  }
  .controls {
    position: absolute; inset-inline-end: var(--gutter); inset-block-end: clamp(.875rem, 2cqi, 2rem);
    display: inline-flex; align-items: center; gap: .125rem; padding: .125rem;
    color: var(--rb-icon); background: var(--rb-surface);
    border: 1px solid color-mix(in srgb, var(--rb-icon) 28%, var(--rb-surface)); border-radius: 999px;
  }
  @supports (backdrop-filter: blur(12px)) {
    .controls { background: color-mix(in srgb, var(--rb-surface) 94%, transparent); backdrop-filter: blur(12px); }
  }
  .controls button {
    display: grid; place-items: center; inline-size: 2.75rem; block-size: 2.75rem;
    border: 0; border-radius: 50%; padding: 0; background: transparent; color: inherit; cursor: pointer;
  }
  .controls button:hover { background: color-mix(in srgb, var(--rb-icon) 9%, transparent); }
  .controls button:focus-visible { outline-offset: -3px; }
  .controls svg { display: block; inline-size: 1.25rem; block-size: 1.25rem; }
  [dir="ltr"] [data-step="prev"] svg, [dir="rtl"] [data-step="next"] svg { transform: scaleX(-1); }
  .counter { font-size: .875rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .sr-only {
    position: absolute; inline-size: 1px; block-size: 1px;
    overflow: hidden; clip-path: inset(50%); white-space: nowrap;
  }
  @container (max-width: 767px) {
    .slide { align-content: start; min-block-size: 0; }
    .slide:has(.copy) .media, .media {
      position: relative; inset: auto; inline-size: 100%; aspect-ratio: 4 / 3;
      max-block-size: 22rem; mask-image: none;
    }
    .slide:not(:has(.copy)) { min-block-size: min(75cqi, 22rem); }
    .slide:not(:has(.copy)) .media {
      position: absolute; inset: 0; block-size: 100%; max-block-size: none; aspect-ratio: auto;
    }
    .slide:not(:has(.media)) { align-content: center; }
    .copy, .slide:not(:has(.media)) .copy {
      inline-size: auto; margin-inline: var(--gutter); padding-block: clamp(1.5rem, 6cqi, 2.5rem);
    }
    .hero:has(.controls) .copy { padding-block-end: 5rem; }
  }
`;
