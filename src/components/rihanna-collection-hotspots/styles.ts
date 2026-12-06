import { css } from 'lit';

export const collectionHotspotStyles = css`
  /* A target centered on the edge of the photo still needs a full hit area. */
  section {
    max-inline-size: 75rem; margin-inline: auto; padding: clamp(22px, 2cqi, 2rem);
    background: transparent;
  }
  section > .inner { display: block; padding: 0; }
  .collection {
    display: grid; grid-template-columns: minmax(0, 1fr); align-items: start;
    overflow-wrap: anywhere;
  }
  .collection-info {
    display: grid; align-content: start; gap: clamp(.875rem, 1.5cqi, 1.5rem);
    min-inline-size: 0; padding: clamp(1.5rem, 2cqi, 2rem); text-align: start;
    align-self: stretch; background: var(--rb-surface);
  }
  .collection-title { font-size: clamp(1.3rem, 2.1cqi, 2.1rem); line-height: 1.4; }
  .collection-rating, .collection-prices {
    display: flex; align-items: center; flex-wrap: wrap; gap: .3rem .6rem;
  }
  .stars {
    position: relative; display: inline-block; direction: ltr; white-space: nowrap;
    color: var(--rb-panel-border); font-size: 1.15rem; line-height: 1.2;
  }
  .stars-fill {
    position: absolute; inset-block-start: 0; left: 0; overflow: hidden;
    inline-size: var(--rating-fill); color: #b27900;
  }
  [dir='rtl'] .stars-fill { left: auto; right: 0; direction: rtl; }
  [data-mode='dark'] .stars-fill { color: #f6c458; }
  .review-count, .original-price { color: var(--rb-copy); font-size: .9rem; }
  .collection-prices { font-variant-numeric: tabular-nums; }
  .current-price { color: var(--rb-heading); font-size: clamp(1.35rem, 2.2cqi, 2.15rem); font-weight: 750; line-height: 1.3; }
  .collection-prices:has(.discount) .current-price, .discount { color: var(--rb-icon); }
  .original-price { text-decoration: line-through; }
  .discount {
    padding: .2rem .6rem; border-radius: 999px;
    background: color-mix(in srgb, var(--rb-icon) 9%, var(--rb-surface)); font-size: .85rem; font-weight: 600;
  }
  .group-action .action { inline-size: 100%; }

  .photo {
    --hotspot-card-inset: 8px;
    --card-surface: #fff; --card-ink: #29272b;
    position: relative; isolation: isolate; z-index: 1; min-inline-size: 0; margin: 0;
  }
  [data-mode='dark'] .photo { --card-surface: #23242a; --card-ink: #f6f4f6; }
  .image-stage { position: relative; aspect-ratio: 16 / 9; }
  .image-stage img {
    display: block; inline-size: 100%; block-size: 100%;
    object-fit: var(--hotspot-fit, cover); object-position: center;
  }
  .dot {
    --dot-size: 1.75rem;
    position: absolute; left: var(--display-x, var(--x)); top: var(--display-y, var(--y));
    transform: translate(-50%, -50%); display: grid; place-items: center;
    width: 44px; height: 44px; border: 0; border-radius: 50%; padding: 0;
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
    width: .625rem; height: .625rem; background: white; box-shadow: 0 0 0 1px rgb(0 0 0 / 15%);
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
    inline-size: min(15rem, 84%); max-block-size: calc(100% - 2 * var(--hotspot-card-inset));
    padding: min(.625rem, 10px) min(.875rem, 14px); padding-inline-end: 50px;
    background: var(--card-surface); color: var(--card-ink); border: 1px solid color-mix(in srgb, var(--card-ink) 18%, transparent);
    border-radius: .875rem; box-shadow: 0 4px 20px rgb(0 0 0 / 16%);
  }
  .card-content {
    display: grid; grid-auto-rows: max-content; align-content: start; justify-items: start; gap: .25rem;
    min-inline-size: 0; min-block-size: 0; overflow: auto; overscroll-behavior: contain;
  }
  .product-name { margin: 0; font: inherit; font-size: 1.06rem; font-weight: 700; line-height: 1.4; }
  .price { font-variant-numeric: tabular-nums; }
  .product-link {
    --link-ink: color-mix(in srgb, var(--card-ink) 70%, var(--rb-link));
    display: inline-flex; align-items: center; justify-content: center; gap: .5em;
    min-block-size: 44px; padding: .25rem .75rem; max-inline-size: 100%;
    border-radius: 999px; color: var(--link-ink); background: color-mix(in srgb, var(--link-ink) 9%, var(--card-surface));
    font-weight: 650; text-decoration: none;
  }
  @media (hover: hover) {
    .product-link:hover { background: color-mix(in srgb, var(--link-ink) 16%, var(--card-surface)); }
  }
  .product-link:focus-visible { outline: 2px solid currentColor; outline-offset: -3px; }
  .close {
    display: grid; place-items: center; position: absolute; inset-block-start: .15rem; inset-inline-end: .15rem;
    width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: transparent;
    color: var(--card-ink); font: inherit; font-size: 1.5rem; line-height: 1; cursor: pointer;
  }
  .close:focus-visible { outline: 2px solid currentColor; outline-offset: -4px; }
  @container (min-width: 48rem) {
    .collection:has(> .photo):has(> .collection-info) {
      grid-template-columns: minmax(0, 1fr) minmax(0, 3fr);
      grid-template-areas: 'details photo';
    }
    .collection:has(> .collection-info) > .photo { grid-area: photo; }
    .collection:has(> .photo) > .collection-info { grid-area: details; }
    .dot { --dot-size: 2rem; }
    .dot::after { width: .75rem; height: .75rem; }
    .product-card { inline-size: min(17rem, 84%); }
    .product-card[data-side]::before {
      content: ''; position: absolute; width: .75rem; height: .75rem;
      background: var(--card-surface); transform: translate(-50%, -50%) rotate(45deg);
      border: solid color-mix(in srgb, var(--card-ink) 18%, transparent); border-width: 0;
    }
    .product-card[data-side='right']::before { left: 0; top: var(--pointer-y); border-width: 0 0 1px 1px; }
    .product-card[data-side='left']::before { left: 100%; top: var(--pointer-y); border-width: 1px 1px 0 0; }
    .product-card[data-side='below']::before { top: 0; left: var(--pointer-x); border-width: 1px 0 0 1px; }
    .product-card[data-side='above']::before { top: 100%; left: var(--pointer-x); border-width: 0 1px 1px 0; }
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
