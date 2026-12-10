import { css } from 'lit';

export const comparisonStyles = css`
  .comparison {
    display: grid; min-inline-size: 0; gap: clamp(1rem, 2.4cqi, 2rem);
  }
  h2[data-centered] { text-align: center; }
  .table-scroll, .cards-scroll {
    min-inline-size: 0; overflow-x: auto; overscroll-behavior-inline: contain; scrollbar-width: thin;
  }
  .table-panel, .compare-card {
    position: relative; isolation: isolate; min-inline-size: 0;
  }
  [data-layout='classic'] .table-panel, .compare-card {
    border: 1px solid var(--rb-panel-border); border-radius: 1.25rem; background: var(--rb-surface);
  }
  /* Paint the frame above edge-to-edge photos and sticky cells, including while scrolling. */
  [data-layout='classic'] .table-panel::after, .compare-card::after {
    content: ''; position: absolute; inset: 0; z-index: 2; pointer-events: none;
    border-radius: inherit; box-shadow: var(--rb-panel-inset-shadow);
  }
  .table-scroll {
    --label-width: 0px;
    --product-min: 10rem;
    position: relative; scroll-padding-inline-start: var(--label-width);
    border-radius: inherit; background: inherit;
  }
  .table-scroll[data-row-labels] { --label-width: clamp(5.25rem, 22cqi, 11rem); }
  :is(.table-scroll, .cards-scroll):focus-visible { outline: 2px solid var(--rb-outline); outline-offset: 2px; }
  table {
    inline-size: 100%; min-inline-size: calc(var(--label-width) + var(--product-count) * var(--product-min));
    table-layout: fixed; border-collapse: separate; border-spacing: 0;
  }
  .label-column { inline-size: var(--label-width); }
  th, td {
    padding: clamp(.75rem, 1.5cqi, 1.4rem) clamp(.6rem, 1.6cqi, 1.5rem);
    text-align: center; line-height: 1.5; overflow-wrap: anywhere;
  }
  th { color: var(--rb-heading); font-weight: 650; }
  :where([data-row-labels]) tr > :first-child {
    position: sticky; inset-inline-start: 0; z-index: 1; text-align: start;
    background: var(--rb-surface);
  }
  [data-layout='classic'] tr > :not(:last-child) { border-inline-end: 1px solid var(--rb-panel-border); }
  [data-layout='classic'] :is(tbody, tfoot) tr > * { border-block-start: 1px solid var(--rb-panel-border); }
  thead th { vertical-align: bottom; }
  .product-link {
    display: grid; justify-items: center; align-content: end; gap: .625rem;
    min-block-size: 2.75rem; color: var(--rb-link); text-decoration: none; border-radius: .375rem;
  }
  .product-image { display: block; object-fit: contain; }
  [data-layout='classic'] .product-image {
    inline-size: min(100%, clamp(5rem, 12cqi, 9rem)); block-size: auto; aspect-ratio: 1; border-radius: .75rem;
  }
  .product-name { font-size: clamp(.95rem, 1.3cqi, 1.15rem); border-radius: .25rem; }
  .product-link:is(:hover, :focus-visible) .product-name {
    color: var(--rb-heading); outline: 1px solid color-mix(in srgb, currentColor 45%, transparent); outline-offset: .15em;
  }
  .price, .regular, .rating { font-variant-numeric: tabular-nums; }
  .price { font-weight: 650; }
  .price:has(+ .regular) { color: var(--rb-icon); }
  .regular { display: block; font-size: .875em; }
  .sr-only {
    position: absolute; inline-size: 1px; block-size: 1px; margin: -1px; padding: 0; border: 0;
    overflow: hidden; clip-path: inset(50%); white-space: nowrap;
  }

  /* Both visual presets keep the product photograph on its own line. */
  .photo {
    position: relative; display: grid; place-items: center; inline-size: 100%; max-block-size: 22rem; overflow: hidden;
  }
  .photo .product-image {
    position: absolute; inset: 0; inline-size: 100%; block-size: 100%;
  }
  .photo-placeholder { inline-size: 2.5rem; block-size: 2.5rem; color: var(--rb-copy); }
  :is([data-layout='editorial'], [data-layout='cards']) .product-link:focus-visible { outline-offset: -3px; }
  .product-meta {
    display: grid; justify-items: center; gap: .3rem; margin-block-start: .35rem; color: var(--rb-copy);
    font-size: .9375rem; font-weight: 400;
  }
  .product-meta :is(.price-line, .rating) {
    display: flex; flex-wrap: wrap; justify-content: center; align-items: baseline; gap: .3em;
  }
  .product-meta .price { font-size: 1.05em; }
  .product-meta .rating { --star-color: #ad7200; }
  [data-mode='dark'] .product-meta .rating { --star-color: #f6c458; }
  .rating-star { color: var(--star-color); }
  .rating-stars {
    direction: ltr; unicode-bidi: isolate; white-space: nowrap;
    background: linear-gradient(to right, var(--star-color) var(--star-fill), var(--rb-panel-border) var(--star-fill));
    background-clip: text; color: transparent;
  }
  @media (forced-colors: active) {
    .rating-stars { background: none; color: GrayText; }
  }
  .action-arrow { margin-inline-start: .45em; }

  [data-layout='editorial'] thead th { vertical-align: top; padding-inline: clamp(.3rem, .7cqi, .75rem); }
  [data-layout='editorial'] .photo {
    aspect-ratio: 1; border-radius: .875rem; background: var(--comparison-odd-label); --rb-copy: var(--comparison-row-copy);
  }
  [data-layout='editorial'] :is(tbody, tfoot) td { background: var(--comparison-odd-row); color: var(--comparison-row-copy); }
  [data-layout='editorial'] :is(tbody, tfoot) th { background: var(--comparison-odd-label); color: var(--comparison-label-ink); }
  [data-layout='editorial'] tbody tr:nth-child(even) td { background: var(--comparison-even-row); }
  [data-layout='editorial'] tbody tr:nth-child(even) th { background: var(--comparison-even-label); }
  [data-layout='editorial'] :is(tbody tr:first-child, tbody:not(:has(tr)) + tfoot tr) > :first-child { border-start-start-radius: .65rem; }
  [data-layout='editorial'] :is(tbody tr:first-child, tbody:not(:has(tr)) + tfoot tr) > :last-child { border-start-end-radius: .65rem; }
  [data-layout='editorial'] tfoot tr > :first-child { border-end-start-radius: .65rem; }
  [data-layout='editorial'] tfoot tr > :last-child { border-end-end-radius: .65rem; }

  .cards-scroll {
    --card-gap: clamp(.625rem, 1.35cqi, 1.25rem);
    --card-pad: clamp(.75rem, 1.5cqi, 1.4rem);
    display: grid; grid-auto-flow: column; column-gap: var(--card-gap);
    grid-template-columns: repeat(var(--product-count), minmax(12.5rem, 1fr));
    scroll-snap-type: inline proximity;
  }
  .compare-card {
    display: flex; flex-direction: column; overflow: clip;
    overflow-wrap: anywhere; scroll-snap-align: start; line-height: 1.5;
  }
  .compare-card[data-featured] { border-color: var(--rb-outline); }
  .card-header { min-inline-size: 0; text-align: center; padding-block-end: 1rem; }
  .card-header .product-link { gap: .875rem; }
  .card-header .photo { aspect-ratio: 4 / 3; background: var(--rb-panel-border); }
  .card-header .product-image { object-fit: cover; }
  .compare-card[data-featured] .photo { background: color-mix(in srgb, var(--rb-button) 28%, var(--rb-surface)); }
  .card-header .product-name { padding-inline: var(--card-pad); font-weight: 700; line-height: 1.4; }
  .card-header .product-meta { padding-inline: var(--card-pad); }
  .card-specs { margin: 0; }
  .spec-pair {
    display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
    align-items: center; gap: .65rem; margin-inline: var(--card-pad); padding-block: .8rem;
    border-block-start: 1px solid var(--rb-panel-border); font-size: .9375rem;
  }
  .spec-pair dd { margin: 0; text-align: end; color: var(--rb-heading); font-weight: 650; }
  .spec-pair[data-unlabeled] dd { grid-column: 1 / -1; text-align: start; }
  .card-specs[data-centered] .spec-pair { grid-template-columns: minmax(0, 1fr); row-gap: .25rem; }
  .card-specs[data-centered] :is(dt, dd) { text-align: center; }
  .card-footer { margin-block-start: auto; padding: .65rem var(--card-pad) var(--card-pad); }
  .card-footer .action { inline-size: 100%; }

  /* Share row heights so long labels, values and product names also align across cards. */
  @supports (grid-template-rows: subgrid) {
    .cards-scroll { grid-template-rows: repeat(var(--card-rows), auto); }
    .compare-card { display: grid; grid-row: 1 / -1; grid-template-rows: subgrid; }
    .card-specs { display: grid; grid-row: 2 / -2; grid-template-rows: subgrid; }
    .card-footer { grid-row: -2 / -1; }
  }

  @container (width < 768px) {
    .table-scroll { --product-min: max(9rem, 49cqi); }
    [data-layout='editorial'] .table-scroll { --product-min: max(7rem, 61cqi); }
    .cards-scroll {
      grid-template-columns: repeat(var(--product-count), calc((100% - var(--card-gap)) / 1.25));
      scrollbar-width: none;
    }
    .cards-scroll::-webkit-scrollbar { display: none; }
    th, td { font-size: .9375rem; }
  }
`;
