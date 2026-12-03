import { css } from 'lit';

export const heroStyles = css`
  :host { container-type: inline-size; }
  section { padding: 0; --shade-angle: 90deg; }
  section[dir="rtl"] { --shade-angle: 270deg; }
  section:has(> [data-width="contained"]) {
    padding: clamp(.5rem, 1.5cqi, 1.25rem) clamp(.875rem, 4cqi, 3rem);
  }
  section[data-mode="light"]:has(> [data-width="contained"]) { background: #fff; }
  .hero {
    --gutter: clamp(1.25rem, 5cqi, 5rem);
    --content-start: max(var(--gutter), calc((100% - 84rem) / 2));
    --hero-image-heading: #fff;
    --hero-image-copy: rgb(255 255 255 / .82);
    --dot-fill: var(--rb-surface);
    --dot-active: var(--rb-icon);
    --dot-edge: var(--rb-icon);
    --dot-shadow: 0 0 0 1px var(--rb-surface);
    background: var(--rb-surface);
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
  .media { position: relative; display: block; }
  [data-layout="overlay"] .media, .slide:not(:has(.copy)) .media { position: absolute; inset: 0; }
  .media img {
    position: absolute; inset: 0; display: block; inline-size: 100%; block-size: 100%;
    object-fit: cover;
  }
  .slide[data-focus="left"] img { object-position: left center; }
  .slide[data-focus="right"] img { object-position: right center; }
  [data-shade="soft"] { --shade-leading: .25; --shade-edge: .06; --shade-bottom: .22; }
  [data-shade="medium"] { --shade-leading: .40; --shade-edge: .12; --shade-bottom: .34; }
  [data-shade="strong"] { --shade-leading: .58; --shade-edge: .20; --shade-bottom: .48; }
  [data-layout="overlay"]:not([data-shade="none"]) .slide:has(.copy) picture.media::after {
    content: ''; position: absolute; inset: 0; pointer-events: none;
    background:
      linear-gradient(var(--shade-angle), rgb(0 0 0 / var(--shade-leading)), rgb(0 0 0 / var(--shade-edge)) 54%, transparent 82%),
      linear-gradient(180deg, rgb(0 0 0 / .12), transparent 42%, rgb(0 0 0 / var(--shade-bottom)));
  }

  .copy {
    position: relative; display: grid; justify-items: start; gap: clamp(.75rem, 1.6cqi, 1.5rem);
    min-inline-size: 0; margin-inline: var(--content-start);
    margin-block: clamp(3.25rem, 7cqi, 7rem);
    text-align: start; overflow-wrap: anywhere;
  }
  .slide:not(:has(.media)) { min-block-size: clamp(14rem, 28cqi, 28rem); }
  .slide:not(:has(.media)) .copy { max-inline-size: 52rem; }
  .hero[data-hero-carousel] .copy { margin-block-end: clamp(4.25rem, 7cqi, 7rem); }
  [data-layout="overlay"] .slide:has(.media) .copy {
    max-inline-size: min(48%, 38rem);
    --rb-heading: var(--hero-image-heading); --rb-copy: var(--hero-image-copy);
  }
  [data-layout="overlay"] .slide:has(.media) .copy :is(h2, p) { text-shadow: 0 4px 26px rgb(0 0 0 / .26); }
  .copy h2 {
    margin: 0; color: var(--rb-heading); font-size: clamp(2rem, 4.65cqi, 4.75rem);
    font-weight: 750; line-height: 1.18; text-wrap: balance;
  }
  [lang="ar"] .copy h2 { line-height: 1.35; }
  .copy p {
    max-inline-size: 55ch; color: var(--rb-copy);
    font-size: clamp(1rem, 1.3cqi, 1.1875rem); line-height: 1.75;
  }
  .copy .action { margin-block-start: .375rem; white-space: normal; }

  .pagination {
    position: absolute; z-index: 2; inset-block-end: clamp(.25rem, 1.25cqi, 1rem);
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
    background: var(--dot-fill) padding-box; border: 1px solid var(--dot-edge);
    box-shadow: var(--dot-shadow);
  }
  .page-dot[aria-current="true"] { inline-size: 62px; }
  .page-dot[aria-current="true"]::after { inline-size: 48px; background-color: var(--dot-active); }
  .page-dot:focus-visible { outline-offset: -3px; background: var(--rb-surface); }
  .sr-only {
    position: absolute; inline-size: 1px; block-size: 1px;
    overflow: hidden; clip-path: inset(50%); white-space: nowrap;
  }

  @container (min-width: 768px) {
    [data-layout="separate"] .slide:has(.media):has(.copy) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    [data-layout="separate"] .slide:has(.copy) .media {
      grid-area: 1 / 2; align-self: stretch;
    }
    [data-layout="separate"] .slide:has(.media) .copy {
      grid-area: 1 / 1; margin-inline: 0; padding-inline: var(--content-start) var(--gutter);
    }
  }
  @container (min-width: 1024px) {
    .hero[data-hero-carousel] { --content-start: max(4rem, var(--gutter), calc((100% - 84rem) / 2)); }
  }
  @container (width < 768px) {
    .slide { align-content: start; min-block-size: 0; }
    [data-layout="separate"] .slide:has(.copy) .media {
      inline-size: 100%; aspect-ratio: 4 / 3;
    }
    .slide:not(:has(.copy)) { min-block-size: min(75cqi, 22rem); }
    .slide:not(:has(.media)) { align-content: center; }
    .copy { margin-block: clamp(1.5rem, 6cqi, 2.5rem); }
    [data-layout="overlay"] .slide:has(.media):has(.copy) {
      align-content: end; min-block-size: clamp(25rem, 110cqi, 34rem);
      padding-block-start: clamp(6rem, 24cqi, 10rem);
    }
    [data-layout="overlay"] .slide:has(.media) .copy { max-inline-size: calc(100% - 2 * var(--gutter)); }
    .hero[data-hero-carousel] .copy { margin-block-end: 4.5rem; }
    .hero[data-layout="separate"]:has([data-hero-viewport] .copy) .pagination {
      /* Stacked copy puts the dots on the section surface, below the artwork. */
      --dot-fill: inherit; --dot-active: inherit; --dot-edge: inherit; --dot-shadow: inherit;
    }
  }
`;
