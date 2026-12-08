import { css } from 'lit';

export const comparisonStyles = css`
  .comparison {
    display: grid; min-inline-size: 0; gap: clamp(1rem, 2.4cqi, 2rem);
  }
  .table-scroll {
    --label-width: clamp(5.25rem, 22cqi, 11rem);
    --product-min: 10rem;
    position: relative; min-inline-size: 0; overflow-x: auto; isolation: isolate;
    overscroll-behavior-inline: contain; scroll-padding-inline-start: var(--label-width);
    border: 1px solid var(--rb-panel-border); border-radius: 1.25rem;
    box-shadow: var(--rb-panel-inset-shadow); scrollbar-width: thin;
  }
  .table-scroll:focus-visible { outline: 2px solid var(--rb-outline); outline-offset: 2px; }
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
  tr > :first-child {
    position: sticky; inset-inline-start: 0; z-index: 1; text-align: start;
    background: var(--rb-surface);
  }
  tr > :not(:last-child) { border-inline-end: 1px solid var(--rb-panel-border); }
  :is(tbody, tfoot) tr > * { border-block-start: 1px solid var(--rb-panel-border); }
  thead th { vertical-align: bottom; }
  .product-link {
    display: grid; justify-items: center; align-content: end; gap: .625rem;
    min-block-size: 2.75rem; color: var(--rb-link); text-decoration: none; border-radius: .375rem;
  }
  .product-image {
    display: block; inline-size: min(100%, clamp(5rem, 12cqi, 9rem)); block-size: auto; aspect-ratio: 1;
    object-fit: contain; border-radius: .75rem;
  }
  .product-name { font-size: clamp(.95rem, 1.3cqi, 1.15rem); }
  .product-link:is(:hover, :focus-visible) .product-name { text-decoration: underline; text-underline-offset: .2em; }
  .price, .regular, .rating { font-variant-numeric: tabular-nums; }
  .price { font-weight: 650; }
  .price:has(+ .regular) { color: var(--rb-icon); }
  .regular { display: block; font-size: .875em; }
  .sr-only {
    position: absolute; inline-size: 1px; block-size: 1px; margin: -1px; padding: 0; border: 0;
    overflow: hidden; clip-path: inset(50%); white-space: nowrap;
  }

  @container (width < 768px) {
    .table-scroll { --product-min: max(9rem, 49cqi); }
    th, td { font-size: .9375rem; }
  }
`;
