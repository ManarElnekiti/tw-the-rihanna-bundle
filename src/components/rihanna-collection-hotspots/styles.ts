import { css } from 'lit';

export const collectionHotspotStyles = css`
  section[data-mode='light'] { background: #fff; }
  .collection {
    position: relative; isolation: isolate;
    display: grid; grid-template-columns: minmax(0, 1fr); align-items: start;
    overflow-wrap: anywhere; overflow: clip;
    border: 1px solid var(--rb-panel-border); border-radius: 1.25rem;
  }
  /* Paint the shared inset shadow above the photo and the solid details panel. */
  .collection::after {
    content: ''; position: absolute; inset: 0; z-index: 1; pointer-events: none;
    border-radius: inherit; box-shadow: var(--rb-panel-inset-shadow);
  }
  .collection-info {
    display: grid; align-content: start; gap: clamp(.875rem, 1.5cqi, 1.5rem);
    min-inline-size: 0; padding: clamp(1rem, 2cqi, 2rem); text-align: start;
    align-self: stretch; background: var(--rb-surface);
  }
  .collection-title { font-size: clamp(1.3rem, 2.1cqi, 2.1rem); line-height: 1.4; }
  .collection-rating, .price-comparison {
    display: flex; align-items: center; gap: .3rem .6rem;
  }
  .collection-rating { flex-wrap: wrap; }
  .stars {
    position: relative; display: inline-block; white-space: nowrap;
    color: var(--rb-panel-border); font-size: 1.15rem; line-height: 1.2;
  }
  .stars-fill {
    position: absolute; inset-block-start: 0; inset-inline-start: 0; overflow: hidden;
    inline-size: var(--rating-fill); color: #b27900;
  }
  [data-mode='dark'] .stars-fill { color: #f6c458; }
  .review-count { font-size: .9rem; }
  .collection-prices {
    display: grid; grid-template-columns: minmax(0, 1fr); justify-items: start;
    gap: .35rem; font-variant-numeric: tabular-nums;
  }
  .collection-prices > * { max-inline-size: 100%; }
  .current-price {
    font-size: clamp(1.65rem, 2.75cqi, 2.65rem); font-weight: 750; line-height: 1.2;
  }
  .current-price:has(+ .price-comparison) { color: var(--rb-icon); }
  .original-price {
    position: relative; min-inline-size: 0;
    color: color-mix(in srgb, var(--rb-copy) 85%, var(--rb-surface));
    font-size: clamp(1rem, 1.5cqi, 1.35rem); line-height: 1.3; text-decoration: none;
  }
  .original-price::after {
    content: ''; position: absolute; inset-inline: 0; inset-block-start: 50%;
    border-block-start: .09em solid currentColor; pointer-events: none;
  }
  .sar-amount { white-space: nowrap; }
  .sar-amount .amount-number { white-space: normal; }
  .sar-symbol { vertical-align: -.09em; }
  .discount {
    display: inline-flex; align-items: center; gap: .22em; padding: .25em .78em; border-radius: 999px;
    color: var(--rb-icon); background: color-mix(in srgb, var(--rb-icon) 10%, var(--rb-surface));
    font-size: clamp(.83rem, 1.1cqi, 1rem); font-weight: 600; line-height: 1.45; white-space: nowrap;
  }

  .photo {
    --hotspot-card-inset: 8px;
    --card-surface: #fff; --card-ink: #29272b;
    position: relative; z-index: 1; min-inline-size: 0; margin: 0;
  }
  [data-mode='dark'] .photo { --card-surface: #23242a; --card-ink: #f6f4f6; }
  .image-stage { position: relative; aspect-ratio: 1; }
  @media (min-width: 600px) {
    .image-stage { aspect-ratio: 16 / 9; }
  }
  .image-stage img {
    display: block; inline-size: 100%; block-size: 100%;
    object-fit: var(--hotspot-fit, cover);
    object-position: var(--hotspot-position-x, 50%) var(--hotspot-position-y, 50%);
  }
  .dot {
    --dot-size: 1.25rem; --hit-radius: 22px;
    /* Retain the complete touch target at the rounded photo edges. */
    position: absolute;
    left: clamp(var(--hit-radius), var(--display-x, var(--x)), calc(100% - var(--hit-radius)));
    top: clamp(var(--hit-radius), var(--display-y, var(--y)), calc(100% - var(--hit-radius)));
    transform: translate(-50%, -50%); display: grid; place-items: center;
    width: calc(2 * var(--hit-radius)); height: calc(2 * var(--hit-radius)); border: 0; border-radius: 50%; padding: 0;
    background: transparent; cursor: pointer;
  }
  .dot::before, .dot::after, .pulse {
    grid-area: 1 / 1; border-radius: 50%; pointer-events: none;
  }
  .dot::before, .dot::after { content: ''; }
  .dot::before {
    width: var(--dot-size); height: var(--dot-size);
    background: rgb(28 25 27 / 60%); border: 1px solid rgb(255 255 255 / 80%);
  }
  .dot::after {
    width: .4375rem; height: .4375rem; background: white; box-shadow: 0 0 0 1px rgb(0 0 0 / 15%);
  }
  .dot[aria-expanded='true']::before { box-shadow: 0 0 0 2px white, 0 0 0 4px var(--rb-icon); }
  .dot:focus-visible {
    z-index: 1; outline: 2px solid white; outline-offset: -3px; box-shadow: 0 0 0 2px #242124;
  }
  .pulse { display: none; }
  @media (prefers-reduced-motion: no-preference) {
    .dot[aria-expanded='false']:not(:focus-visible) .pulse {
      display: block; width: var(--dot-size); height: var(--dot-size);
      border: 1px solid white; animation: hotspot-pulse 2.8s ease-out infinite;
    }
    @keyframes hotspot-pulse {
      0%, 100% { transform: scale(1); opacity: 0; }
      12% { opacity: .65; }
      72%, 99% { transform: scale(1.55); opacity: 0; }
    }
  }

  .product-card {
    position: absolute; z-index: 2; left: var(--card-x, var(--hotspot-card-inset)); top: var(--card-y, var(--hotspot-card-inset));
    display: grid; grid-template-rows: minmax(0, 1fr);
    inline-size: min(13.5rem, 84%); max-block-size: calc(100% - 2 * var(--hotspot-card-inset));
    padding-block: min(.625rem, 10px); padding-inline: min(.875rem, 14px) 50px;
    background: var(--card-surface); color: var(--card-ink); border: 1px solid color-mix(in srgb, var(--card-ink) 18%, transparent);
    border-radius: .875rem; box-shadow: 0 4px 20px rgb(0 0 0 / 16%);
  }
  .card-content {
    display: grid; grid-auto-rows: max-content; align-content: start; justify-items: start; gap: .25rem;
    min-inline-size: 0; min-block-size: 0; overflow: hidden auto; overscroll-behavior: contain;
  }
  .card-content[aria-busy='true'] { overflow: hidden; }
  .card-content[aria-busy='true'] .product-name {
    max-inline-size: 100%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
  }
  .product-name { margin: 0; font-size: 0.9rem; font-weight: 700; line-height: 1.4; }
  .price { font-variant-numeric: tabular-nums; }
  .product-link {
    --link-ink: color-mix(in srgb, var(--card-ink) 70%, var(--rb-link));
    position: relative; isolation: isolate; display: inline-flex; align-items: center; justify-content: center; gap: .35em;
    min-height: 44px; max-inline-size: 100%; padding: .45rem .65rem;
    border-radius: 999px; color: var(--link-ink); font-size: .85rem; line-height: 1.25; font-weight: 650; text-decoration: none;
  }
  .product-link::before {
    content: ''; position: absolute; z-index: -1; inset: 5px 0; border-radius: inherit;
    background: color-mix(in srgb, var(--link-ink) 9%, var(--card-surface));
  }
  @media (hover: hover) {
    .product-link:hover::before { background: color-mix(in srgb, var(--link-ink) 16%, var(--card-surface)); }
  }
  .product-link:focus-visible { outline: 2px solid currentColor; outline-offset: -3px; }
  .close {
    display: grid; place-items: center; position: absolute; inset-block-start: .15rem; inset-inline-end: .15rem;
    width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: transparent;
    color: var(--card-ink); font: inherit; font-size: 1.2rem; line-height: 1; cursor: pointer;
  }
  .close:focus-visible { outline: 2px solid currentColor; outline-offset: -4px; }
  @container (min-width: 48rem) {
    .collection:has(> .collection-info) { grid-template-columns: minmax(0, 35fr) minmax(0, 65fr); }
    .collection-info { order: -1; }
    .dot { --dot-size: 1.625rem; }
    .dot::after { width: .625rem; height: .625rem; }
    .product-link { font-size: .925rem; padding-inline: .8rem; }
    .product-card { inline-size: min(17rem, 84%); }
    .product-card[data-side]::before {
      content: ''; position: absolute; width: .75rem; height: .75rem;
      background: var(--card-surface); transform: translate(-50%, -50%) rotate(45deg);
      border-style: solid; border-color: color-mix(in srgb, var(--card-ink) 18%, transparent);
    }
    .product-card[data-side='right']::before { left: 0; top: var(--pointer-y); border-width: 0 0 1px 1px; }
    .product-card[data-side='left']::before { left: 100%; top: var(--pointer-y); border-width: 1px 1px 0 0; }
    .product-card[data-side='below']::before { top: 0; left: var(--pointer-x); border-width: 1px 0 0 1px; }
    .product-card[data-side='above']::before { top: 100%; left: var(--pointer-x); border-width: 0 1px 1px 0; }
  }
  @container (min-width: 64rem) {
    .collection:has(> .collection-info) { min-block-size: var(--rb-banner-min-height); }
    .photo:has(+ .collection-info) { align-self: stretch; }
    .photo:has(+ .collection-info) .image-stage {
      --hotspot-reframe: 1;
      position: absolute; inset: 0; aspect-ratio: auto;
    }
  }
  @media (forced-colors: active) {
    .stars { forced-color-adjust: none; color: GrayText; }
    .stars-fill, [data-mode='dark'] .stars-fill { color: Highlight; }
    .dot[aria-expanded='false']:not(:focus-visible) .pulse { display: none; animation: none; }
    .dot::before { background: ButtonFace; border-color: ButtonText; }
    .dot::after { background: ButtonText; }
    .dot[aria-expanded='true']::before { outline: 2px solid Highlight; }
    .product-card { border: 1px solid CanvasText; }
    .product-link { border: 1px solid LinkText; color: LinkText; }
  }
`;
