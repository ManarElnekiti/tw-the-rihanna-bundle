import { css } from 'lit';

export const collectionHotspotStyles = css`
  /* A target centered on the edge of the photo still needs a full hit area. */
  section { padding: clamp(22px, 2cqi, 2rem); }
  .collection {
    display: grid; grid-template-columns: minmax(0, 1fr); align-items: start;
    overflow-wrap: anywhere;
  }
  .collection-info {
    display: grid; align-content: start; gap: clamp(.875rem, 1.5cqi, 1.5rem);
    min-inline-size: 0; padding-block-start: 1.5rem; text-align: start;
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
    --hotspot-desktop: 0; --hotspot-card-inset: 8px;
    position: relative; isolation: isolate; min-inline-size: 0; margin: 0;
  }
  .image-stage {
    position: relative; aspect-ratio: 16 / 9;
    background: var(--rb-surface);
  }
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
    position: absolute; inset-inline: var(--hotspot-card-inset); inset-block-end: var(--hotspot-card-inset); z-index: 2;
    min-inline-size: 0; padding: .875rem 1rem; padding-inline-end: 3.25rem;
    background: var(--rb-surface); color: var(--rb-copy); border: 1px solid var(--rb-panel-border);
    border-radius: .875rem; box-shadow: 0 4px 20px rgb(0 0 0 / 16%);
  }
  .card-content { display: grid; justify-items: start; gap: .2rem; min-inline-size: 0; }
  .product-name { margin: 0; color: var(--rb-heading); font: inherit; font-size: 1.06rem; font-weight: 700; line-height: 1.45; }
  .price { color: var(--rb-copy); font-variant-numeric: tabular-nums; }
  .product-link {
    display: inline-flex; align-items: center; gap: .4em; min-block-size: 2.75rem;
    color: var(--rb-link); font-weight: 650; text-decoration: underline; text-underline-offset: .18em;
  }
  .close {
    display: grid; place-items: center; position: absolute; inset-block-start: .15rem; inset-inline-end: .15rem;
    width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: transparent;
    color: var(--rb-heading); font: inherit; font-size: 1.5rem; line-height: 1; cursor: pointer;
  }
  .close:focus-visible { outline-offset: -4px; }
  @container (min-width: 48rem) {
    .collection:has(> .photo):has(> .collection-info) {
      grid-template-columns: minmax(0, 1fr) minmax(0, 3fr);
      grid-template-areas: 'details photo';
    }
    .collection:has(> .collection-info) > .photo { grid-area: photo; }
    .collection:has(> .photo) > .collection-info {
      grid-area: details; padding-block: clamp(.75rem, 2cqi, 2rem);
      padding-inline-end: clamp(22px, 2cqi, 2.5rem);
    }
    .photo { --hotspot-desktop: 1; }
    .dot { --dot-size: 2rem; }
    .dot::after { width: .75rem; height: .75rem; }
    .product-card {
      inset: auto; left: var(--card-x); top: var(--card-y);
      inline-size: min(17rem, calc(100% - 1.25rem));
    }
    .product-card[data-side]::before {
      content: ''; position: absolute; width: .75rem; height: .75rem;
      background: var(--rb-surface); transform: translate(-50%, -50%) rotate(45deg);
      border: solid var(--rb-panel-border); border-width: 0;
    }
    .product-card[data-side='right']::before { left: 0; top: var(--pointer-y); border-width: 0 0 1px 1px; }
    .product-card[data-side='left']::before { left: 100%; top: var(--pointer-y); border-width: 1px 1px 0 0; }
    .product-card[data-side='below']::before { top: 0; left: var(--pointer-x); border-width: 1px 0 0 1px; }
    .product-card[data-side='above']::before { top: 100%; left: var(--pointer-x); border-width: 0 1px 1px 0; }
  }
  /* Keep every product reachable when the bottom card would cover a marker. */
  .photo[data-docked] .product-card, .photo[data-failed] .product-card {
    position: relative; inset: auto; inline-size: auto; margin-block-start: 1rem;
  }
  .photo[data-docked] .product-card::before, .photo[data-failed] .product-card::before { display: none; }
  .photo[data-failed] .image-stage { display: flex; flex-wrap: wrap; gap: .5rem; aspect-ratio: auto; }
  .fallback-point {
    min-block-size: 44px; max-inline-size: 100%; padding: .5rem 1rem; border: 1px solid var(--rb-panel-border);
    border-radius: 1rem; background: var(--rb-surface); color: var(--rb-heading);
    font: inherit; overflow-wrap: anywhere; cursor: pointer;
  }
  .fallback-point[aria-expanded='true'] { border-color: var(--rb-icon); }
  @media (forced-colors: active) {
    .stars { forced-color-adjust: none; color: GrayText; }
    .stars-fill, [data-mode='dark'] .stars-fill { color: Highlight; }
    .dot[aria-expanded='false']:not(:focus-visible) .pulse { display: none; animation: none; }
    .dot::before { background: ButtonFace; border-color: ButtonText; }
    .dot::after { background: ButtonText; }
    .dot[aria-expanded='true']::before, .fallback-point[aria-expanded='true'] { outline: 2px solid Highlight; }
    .product-card { border: 1px solid CanvasText; }
  }
`;
