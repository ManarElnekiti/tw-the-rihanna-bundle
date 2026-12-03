import { css } from 'lit';

export const heroStyles = css`
  :host { container-type: inline-size; }
  section { padding: 0; background: transparent; }
  section:has(> [data-width="contained"]) {
    padding: clamp(.5rem, 1.5cqi, 1.25rem) clamp(.875rem, 4cqi, 3rem);
  }
  .hero {
    --gutter: clamp(1.25rem, 5cqi, 5rem);
    --content-start: max(var(--gutter), calc((100% - 84rem) / 2));
    --copy-width: min(39%, 38rem);
    position: relative; background: var(--rb-surface);
  }
  .hero[data-width="contained"] {
    max-inline-size: 72rem; margin-inline: auto; border-radius: 1.25rem; overflow: clip;
  }

  /* The tallest slide reserves the track height, including inactive wrapped copy. */
  .slides { display: grid; grid-template-columns: minmax(0, 1fr); }
  .slide {
    grid-area: 1 / 1; min-inline-size: 0; position: relative; isolation: isolate;
    display: grid; align-items: center;
    min-block-size: clamp(23rem, 44cqi, 42rem); overflow: clip;
  }
  .slide[inert] { visibility: hidden; }
  [data-hero-carousel] [data-hero-viewport] { touch-action: pan-y pinch-zoom; }
  .hero:focus-visible { outline: 2px solid var(--rb-outline); outline-offset: -3px; }
  .media { position: absolute; inset: 0; display: block; }
  .media img { display: block; inline-size: 100%; block-size: 100%; object-fit: cover; }
  [data-layout="separate"] .slide:has(.copy) .media {
    inset-inline-start: calc(var(--content-start) + var(--copy-width));
    mask-image: linear-gradient(var(--fade-angle, 90deg), transparent, black min(10cqi, 9rem));
  }
  [dir="rtl"] .media { --fade-angle: 270deg; }

  .copy {
    position: relative; display: grid; justify-items: start; gap: clamp(.75rem, 1.6cqi, 1.5rem);
    inline-size: var(--copy-width); min-inline-size: 0; margin-inline-start: var(--content-start);
    margin-block: clamp(3.25rem, 7cqi, 7rem);
    text-align: start; overflow-wrap: anywhere;
  }
  .slide:not(:has(.media)) { min-block-size: clamp(14rem, 28cqi, 28rem); }
  .slide:not(:has(.media)) .copy { inline-size: min(calc(100% - 2 * var(--content-start)), 52rem); }
  .hero[data-hero-carousel] .copy { margin-block-end: clamp(4.25rem, 7cqi, 7rem); }
  [data-layout="overlay"] .slide:has(.media) .copy {
    isolation: isolate; inline-size: fit-content; max-inline-size: var(--copy-width);
  }
  /* Preserve the ink/surface contrast immediately behind the copy; feather only its edges. */
  [data-layout="overlay"] .slide:has(.media) .copy::before {
    --soft-edge: clamp(.65rem, 1.25cqi, 1.25rem);
    content: ''; position: absolute; z-index: -1; pointer-events: none;
    inset: calc(-3 * var(--soft-edge)); border-radius: calc(2 * var(--soft-edge));
    background: var(--rb-surface); filter: blur(var(--soft-edge));
  }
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

  .pagination, .rotation { position: absolute; z-index: 2; inset-block-end: clamp(.25rem, 1.25cqi, 1rem); }
  .pagination {
    display: flex; align-items: center; inline-size: max-content;
    inset-inline: 0; margin-inline: auto;
  }
  .hero:has([data-hero-viewport] .media) .pagination {
    --dot-fill: rgb(255 255 255 / .55);
    --dot-active: rgb(255 255 255 / .96);
    --dot-edge: rgb(0 0 0 / .82);
    --dot-shadow: 0 1px 3px rgb(0 0 0 / .15);
  }
  .page-dot {
    display: grid; place-items: center; inline-size: 24px; block-size: 44px;
    padding: 0; border: 0; border-radius: 999px; background: transparent; cursor: pointer;
  }
  .page-dot::after {
    content: ''; inline-size: 10px; block-size: 10px; border-radius: 999px;
    background: var(--dot-fill, var(--rb-surface)) padding-box; border: 1px solid var(--dot-edge, var(--rb-icon));
    box-shadow: var(--dot-shadow, 0 0 0 1px var(--rb-surface));
  }
  .page-dot[aria-current="true"] { inline-size: 62px; }
  .page-dot[aria-current="true"]::after { inline-size: 48px; background-color: var(--dot-active, var(--rb-icon)); }
  .page-dot:focus-visible { outline-offset: -3px; background: var(--rb-surface); }
  .rotation { inset-inline-end: .75rem; }
  .sr-only {
    position: absolute; inline-size: 1px; block-size: 1px;
    overflow: hidden; clip-path: inset(50%); white-space: nowrap;
  }

  @container (min-width: 1024px) {
    .hero[data-hero-carousel] { --content-start: max(4rem, var(--gutter), calc((100% - 84rem) / 2)); }
  }
  @container (max-width: 767px) {
    .slide { align-content: start; min-block-size: 0; }
    [data-layout="separate"] .slide:has(.copy) .media {
      position: relative; inset: auto; inline-size: 100%; aspect-ratio: 4 / 3;
      max-block-size: 22rem; mask-image: none;
    }
    .slide:not(:has(.copy)) { min-block-size: min(75cqi, 22rem); }
    .slide:not(:has(.media)) { align-content: center; }
    .copy, .slide:not(:has(.media)) .copy {
      inline-size: auto; margin-inline: var(--gutter); margin-block: clamp(1.5rem, 6cqi, 2.5rem);
    }
    [data-layout="overlay"] .slide:has(.media):has(.copy) {
      align-content: end; min-block-size: clamp(25rem, 110cqi, 34rem);
      padding-block-start: clamp(6rem, 24cqi, 10rem);
    }
    [data-layout="overlay"] .slide:has(.media) .copy { max-inline-size: calc(100% - 2 * var(--gutter)); }
    .hero[data-hero-carousel] .copy { margin-block-end: 4.5rem; }
    .hero[data-layout="separate"]:has([data-hero-viewport] .copy) .pagination {
      /* Stacked copy puts the dots on the section surface, below the artwork. */
      --dot-fill: initial; --dot-active: initial; --dot-edge: initial; --dot-shadow: initial;
    }
  }
  @container (max-width: 22rem) {
    .rotation { inset-block: .5rem auto; inset-inline-end: .5rem; }
    .hero:has(.rotation) .slide:not(:has(.media)) .copy { margin-block-start: 3.75rem; }
  }
`;
