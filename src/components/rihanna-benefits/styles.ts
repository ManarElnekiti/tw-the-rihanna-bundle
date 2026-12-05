import { css } from 'lit';

export const benefitStyles = css`
  .benefits {
    --benefit-gap: clamp(.75rem, 2cqi, 1.5rem);
    display: grid; gap: clamp(1.25rem, 4cqi, 3rem); overflow-wrap: anywhere;
  }
  header { display: grid; justify-items: start; gap: .5rem; }
  header p { max-inline-size: 65ch; white-space: pre-line; }
  [data-centered] header { justify-items: center; text-align: center; }
  .layout, .items { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--benefit-gap); }
  .items { margin: 0; padding: 0; list-style: none; }
  .items > li { min-inline-size: 0; }
  .card {
    display: flex; flex-direction: column; align-items: center; gap: .625rem;
    block-size: 100%; padding: 1rem .5rem; border: 1px solid var(--rb-panel-border); border-radius: 1.25rem;
    background-color: var(--rb-surface); box-shadow: var(--rb-panel-inset-shadow);
    color: var(--rb-copy); text-align: center; text-decoration: none;
  }
  .icon {
    display: grid; place-items: center; flex: none; inline-size: 3.5rem; block-size: 3.5rem;
    margin-block-end: .25rem; border-radius: 50%; color: var(--rb-icon); font-size: 1.625rem;
    background-color: color-mix(in srgb, var(--rb-icon) 9%, var(--rb-surface));
  }
  .icon img { inline-size: 100%; block-size: 100%; object-fit: contain; border-radius: inherit; }
  /* A native icon's glyph overrides the check when the Salla icon stylesheet is available. */
  :where(.icon i)::before { content: '✓'; }
  .card-title { margin: 0; color: var(--rb-heading); font-size: clamp(1rem, 1.2cqi, 1.2rem); line-height: 1.5; }
  .card p { font-size: .9375rem; line-height: 1.8; white-space: pre-line; }
  [data-layout="grid"] .card, .card.rb-glass-surface { padding: clamp(1rem, 2.5cqi, 1.75rem); }
  [data-layout="editorial"] .card { padding: 1.5rem; align-items: flex-start; text-align: start; }
  [data-layout="editorial"] li:first-child .card-title { font-size: clamp(1.25rem, 2cqi, 1.65rem); }
  .media { min-inline-size: 0; margin: 0; aspect-ratio: 4 / 3; overflow: hidden; border-radius: 1.25rem; }
  .media img { display: block; inline-size: 100%; block-size: 100%; object-fit: cover; }

  @media (hover: hover) {
    a.card:hover { border-color: var(--rb-outline); }
    @media (prefers-reduced-motion: no-preference) { a.card { transition: border-color .18s ease; } }
  }
  @container (min-width: 360px) {
    .benefits:not([data-layout="editorial"]) .items:not([data-count="1"]) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @container (min-width: 768px) {
    .benefits[data-layout="row"] .items:is([data-count="3"], [data-count="5"], [data-count="6"]) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .benefits[data-layout="row"] .items[data-count="4"] { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    [data-layout="image"] .layout { grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); align-items: center; }
    [data-layout="image"] .media { max-block-size: 32.5rem; }
    [data-layout="image"] .card { align-items: flex-start; text-align: start; }
    [data-layout="editorial"] .items { grid-template-columns: repeat(6, minmax(0, 1fr)); }
    [data-layout="editorial"] li { grid-column: span 3; }
    [data-layout="editorial"] li:first-child { grid-column: span 4; }
    [data-layout="editorial"] li:nth-child(2) { grid-column: span 2; }
    [data-layout="editorial"] li:only-child, [data-layout="editorial"] [data-count="3"] li:last-child { grid-column: 1 / -1; }
    [data-layout="editorial"] [data-count="5"] li:nth-child(n+3) { grid-column: span 2; }
  }
`;
