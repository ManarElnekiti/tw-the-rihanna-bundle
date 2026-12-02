import { css } from 'lit';

export const visualLinkStyles = css`
  .featured {
    display: grid; gap: clamp(1.25rem, 4cqi, 3rem);
    --rb-gap: clamp(.65rem, 1.6cqi, 1.15rem); --ratio: 4 / 3; --columns: 2;
    --rail-visible: 1.75; --rail-gaps: 1;
  }
  header { display: grid; gap: .5rem; }
  [data-centered] header { justify-items: center; text-align: center; }
  [data-preset="portrait-collection"], [data-preset="editorial-list"] { --ratio: 4 / 5; }
  [data-preset="landscape-overlay"], [data-preset="editorial-landscape"] { --ratio: 16 / 10; }
  :is([data-preset^="editorial-"], [data-preset="landscape-overlay"], [data-preset="mini-horizontal-cards"]) { --columns: 1; }
  ul { list-style: none; margin: 0; padding: 0; }
  li, .rail, .copy { min-inline-size: 0; }
  .eyebrow {
    display: block; margin-block-end: .4em; font-size: .85rem; font-weight: 650;
    color: var(--rb-copy); overflow-wrap: anywhere;
  }
  .cards { display: grid; grid-template-columns: repeat(min(var(--count), var(--columns)), minmax(0, 1fr)); gap: var(--rb-gap); }
  .card {
    position: relative; display: flex; flex-direction: column; box-sizing: border-box; block-size: 100%;
    overflow: hidden; isolation: isolate; text-decoration: none; color: var(--rb-copy);
    border: 1px solid color-mix(in srgb, var(--rb-copy) 20%, var(--rb-surface));
    border-radius: .875rem; background: var(--rb-surface);
  }
  a.card:focus-visible::after {
    content: ''; position: absolute; inset: 2px; z-index: 1; border-radius: inherit;
    border: 2px solid white; outline: 2px solid #25252a; pointer-events: none;
  }
  a.card:focus-visible .copy { text-decoration: underline; text-underline-offset: .2em; }
  @media (hover: hover) {
    a.card:hover { border-color: var(--rb-copy); }
    a.card:hover .cta { text-decoration: underline; text-underline-offset: .2em; }
  }
  .media { position: relative; display: block; aspect-ratio: var(--ratio); background-color: color-mix(in srgb, var(--rb-copy) 8%, var(--rb-surface)); }
  img { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; }
  .missing-image { display: none; }
  img[hidden] + .missing-image { display: grid; position: absolute; inset: 0; place-items: center; padding: .5rem; text-align: center; }
  .copy { display: grid; align-content: start; gap: 6px; padding: clamp(12px, 2.2cqi, 24px); overflow-wrap: anywhere; }
  h3 { margin: 0; color: var(--rb-heading); line-height: 1.45; font-size: clamp(1rem, 1.6cqi, 1.3rem); }
  .copy p { color: var(--rb-copy); font-size: .94rem; line-height: 1.65; }
  .cta { display: inline-flex; gap: 4px; align-items: center; width: fit-content; margin-block-start: 4px; color: var(--rb-link); font-weight: 650; }
  .cta svg { flex: none; width: 1em; height: 1em; }
  .cta:dir(rtl) svg { transform: rotate(180deg); }

  :is([data-preset="landscape-overlay"], [data-preset="mosaic"]) .card { display: grid; grid-template-columns: minmax(0, 1fr); }
  :is([data-preset="landscape-overlay"], [data-preset="mosaic"]) :is(.media, .copy) { grid-area: 1 / 1; }
  :is([data-preset="landscape-overlay"], [data-preset="mosaic"]) .media { inline-size: 100%; min-block-size: 100%; }
  :is([data-preset="landscape-overlay"], [data-preset="mosaic"]) .media + .copy {
    align-self: end; position: relative; padding-block-start: 2.5rem;
    background: linear-gradient(transparent, rgb(0 0 0 / .76) 2rem, rgb(0 0 0 / .86));
  }
  :is([data-preset="landscape-overlay"], [data-preset="mosaic"]) .media + .copy :is(h3, p, .cta) { color: #fff; }
  [data-preset="mini-horizontal-cards"] .card {
    display: flex; flex-direction: row; align-items: center; gap: 12px; padding: 12px;
  }
  [data-preset="mini-horizontal-cards"] .media {
    flex: none; inline-size: clamp(58px, 8cqi, 88px); aspect-ratio: 1; overflow: hidden; border-radius: .5rem;
  }
  [data-preset="mini-horizontal-cards"] .copy { padding: 0; }
  [data-preset="mosaic"] .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  [data-preset="mosaic"] .media { --ratio: 1.2; }
  [data-preset="mosaic"] li:nth-child(n+7) { grid-column: span 2; }
  [data-preset="mosaic"] li:nth-child(n+7) .media { --ratio: 2.1; }
  @container (max-width: 767px) {
    [data-preset="mosaic"] li:nth-child(2) { grid-column: 2; grid-row: 1 / span 2; }
    [data-preset="mosaic"] li:nth-child(4) { grid-column: 1; grid-row: 3 / span 2; }
  }
  @container (max-width: 679px) { [data-mobile="two"] { --rail-visible: 2.25; --rail-gaps: 2; } }
  @container (min-width: 680px) {
    .featured { --columns: 3; --rail-visible: 2.5; --rail-gaps: 2; }
    :is([data-preset^="editorial-"], [data-preset="landscape-overlay"], [data-preset="mini-horizontal-cards"]) { --columns: 2; }
  }
  @container (min-width: 768px) {
    [data-preset="mosaic"] .cards { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    [data-preset="mosaic"] li:nth-child(3), [data-preset="mosaic"] li:nth-child(4) { grid-row: span 2; }
  }
  @container (min-width: 1024px) {
    .featured { --rail-visible: 4.25; --rail-gaps: 4; }
    :is([data-preset="compact-media"], [data-preset="portrait-collection"]) { --columns: 4; }
    [data-preset="mini-horizontal-cards"][data-mini-columns="4"] { --columns: 4; }
    [data-preset="landscape-overlay"] { --columns: 3; }
  }
`;
