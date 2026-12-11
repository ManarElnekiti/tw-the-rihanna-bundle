import { css } from 'lit';

export const productFeatureStyles = css`
  .product-features { display: grid; gap: 1rem; }
  header {
    display: grid; gap: .75rem; justify-items: center; text-align: center; overflow-wrap: anywhere;
  }
  header p { max-inline-size: 65ch; white-space: pre-line; }
  header .action { white-space: normal; }
  .layout {
    --feature-layout-gap: clamp(1.25rem, 3cqi, 2.625rem);
    display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--feature-layout-gap);
  }
  .product-image {
    position: relative; inline-size: 100%; aspect-ratio: 4 / 3; margin: 0;
  }
  .product-image img {
    position: absolute; inset: 0; inline-size: 100%; block-size: 100%;
    object-fit: cover; border-radius: 1.25rem;
  }
  [data-focus="left"] .product-image img { object-position: left center; }
  [data-focus="right"] .product-image img { object-position: right center; }
  [data-layout="centered-features"] .product-image {
    aspect-ratio: 1; max-inline-size: 35rem; justify-self: center;
  }

  .features {
    display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem;
    min-inline-size: 0; padding: 0; margin: 0; list-style: none;
  }
  .feature {
    display: flex; align-items: center; gap: .875rem; min-inline-size: 0; padding: 1.25rem 1.375rem;
    border: 1px solid var(--rb-panel-border); border-radius: 1.25rem; background-color: var(--rb-surface);
    box-shadow: var(--rb-panel-inset-shadow);
  }
  .feature-image {
    display: block; overflow: hidden; flex: none;
    inline-size: 3.625rem; block-size: 3.625rem; border-radius: .75rem;
    background-color: color-mix(in srgb, var(--rb-accent) 9%, var(--rb-surface));
  }
  .feature-image img { display: block; inline-size: 100%; block-size: 100%; object-fit: cover; }
  .feature-copy { min-inline-size: 0; overflow-wrap: anywhere; }
  .feature h3 {
    margin: 0; color: var(--rb-heading); font-size: clamp(1rem, 1.25cqi, 1.18rem);
    font-weight: 800; line-height: 1.4; text-wrap: balance;
  }
  .feature p { font-size: clamp(.875rem, 1cqi, .95rem); line-height: 1.7; white-space: pre-line; }
  .feature h3 + p { margin-block-start: .55rem; }

  @container (min-width: 768px) {
    .product-image { aspect-ratio: 16 / 10; }
    [data-layout="centered-features"] .feature { flex-direction: column; justify-content: center; text-align: center; }
    [data-layout="media-start-grid"] .feature { flex-direction: column; align-items: flex-start; }
    :is([data-layout="centered-features"], [data-layout="media-start-grid"]) .features:has(> :nth-child(2)) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  @container (width > 1024px) {
    .product-features { row-gap: clamp(2rem, 3cqi, 3rem); }
    [data-layout^="media-start-"] .layout:has(> .product-image) {
      grid-template-columns: minmax(0, 1.04fr) minmax(0, 1fr); align-items: center;
    }
    .product-image { min-block-size: 26.25rem; aspect-ratio: 1; max-block-size: 38.75rem; }
    :is([data-layout="centered-features"], [data-layout="media-start-grid"]) .feature { min-block-size: 10rem; }
    [data-layout="centered-features"] .features:not(:has(> :nth-child(2))) {
      inline-size: min(100%, 35rem); justify-self: center;
    }

    /* One ordered list shares the grid's outer tracks around the central photograph. */
    .layout[data-flanked] { grid-template-columns: minmax(0, .78fr) minmax(0, 1.28fr) minmax(0, .78fr); align-items: center; }
    [data-flanked] .product-image { grid-area: 1 / 2; z-index: 1; aspect-ratio: 4 / 5; min-block-size: 0; }
    .layout[data-flanked] .features {
      grid-area: 1 / 1 / 2 / -1; grid-template-columns: subgrid; column-gap: var(--feature-layout-gap);
      grid-auto-flow: row dense;
    }
    [data-flanked] .feature { grid-column: 1; }
    [data-flanked] .feature:nth-child(n+3), [data-flanked] .feature:nth-child(2):last-child { grid-column: 3; }
    [data-flanked] .feature:nth-child(3):last-child { grid-row: 1 / span 2; align-self: center; }
  }
`;
