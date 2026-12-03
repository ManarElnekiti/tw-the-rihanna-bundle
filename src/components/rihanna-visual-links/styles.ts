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
  .cards {
    --tracks: min(var(--count), var(--columns));
    display: grid; grid-template-columns: repeat(var(--tracks), minmax(0, 1fr)); gap: var(--rb-gap);
  }
  [data-centered]:not([data-preset="mosaic"]) .cards { display: flex; flex-wrap: wrap; justify-content: center; }
  [data-centered]:not([data-preset="mosaic"]) .cards > li {
    flex: 0 0 calc((100% - (var(--tracks) - 1) * var(--rb-gap)) / var(--tracks));
  }
  .rb-slider { padding-block: 6px 14px; margin-block: -6px -14px; }
  .card {
    --card-border: color-mix(in srgb, var(--rb-copy) 20%, var(--rb-surface));
    position: relative; display: grid; grid-template-columns: minmax(0, 1fr); block-size: 100%;
    overflow: hidden; isolation: isolate; text-decoration: none; color: var(--rb-copy);
    border: 1px solid var(--card-border);
    border-radius: .875rem; background: var(--rb-surface);
  }
  a.card:focus-visible::after {
    content: ''; position: absolute; inset: 2px; z-index: 2; border-radius: inherit;
    border: 2px solid white; outline: 2px solid #25252a; pointer-events: none;
  }
  @media (hover: hover) {
    a.card:is(:hover, :focus-visible) {
      border-color: color-mix(in srgb, var(--rb-accent) 42%, var(--card-border));
      box-shadow: 0 5px 12px rgb(0 0 0 / .14);
    }
    @media (prefers-reduced-motion: no-preference) {
      a.card, a.card img, a.card .cta svg { transition: transform .22s ease; }
      a.card { transition-property: transform, border-color, box-shadow; }
      a.card:is(:hover, :focus-visible) { transform: translateY(-4px); }
      a.card:is(:hover, :focus-visible) img { transform: scale(1.045); }
      a.card:is(:hover, :focus-visible) .cta svg { transform: rotate(var(--arrow-angle, 0deg)) translateX(3px); }
    }
  }
  .media, .copy { grid-area: 1 / 1; }
  .media {
    position: relative; display: block; overflow: hidden; inline-size: 100%; min-block-size: 100%; aspect-ratio: var(--ratio);
    background-color: color-mix(in srgb, var(--rb-copy) 8%, var(--rb-surface));
  }
  img { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; }
  .missing-image { display: none; }
  img[hidden] + .missing-image { display: grid; position: absolute; inset: 0; place-items: center; padding: .5rem; text-align: center; }
  .copy { position: relative; align-self: end; display: grid; gap: 6px; padding: clamp(14px, 2cqi, 22px); overflow-wrap: anywhere; }
  h3 { margin: 0; color: var(--rb-heading); line-height: 1.45; font-size: clamp(1rem, 1.6cqi, 1.3rem); }
  .copy p { color: var(--rb-copy); font-size: .94rem; line-height: 1.65; }
  .cta { display: inline-flex; gap: 4px; align-items: center; width: fit-content; margin-block-start: 4px; color: var(--rb-link); font-weight: 650; }
  .cta svg { flex: none; width: 1em; height: 1em; transform: rotate(var(--arrow-angle, 0deg)); }
  .cta:dir(rtl) { --arrow-angle: 180deg; }

  .featured:not([data-preset="mini-horizontal-cards"]) .media + .copy {
    --rb-heading: #fff; --rb-copy: #f4f4f4; --rb-link: #fff;
    padding-block-start: clamp(28px, 4cqi, 62px);
    background: linear-gradient(180deg, transparent, rgb(0 0 0 / .14) 32%, rgb(0 0 0 / .56));
    text-shadow: 0 1px 2px rgb(0 0 0 / .9), 0 1px 5px rgb(0 0 0 / .7);
  }
  .media + .copy h3 { font-weight: 800; line-height: 1.4; text-wrap: balance; }
  .media + .copy .cta { font-size: .86rem; font-weight: 750; }
  .media + .copy p {
    display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden;
  }
  [data-preset="mini-horizontal-cards"] .card {
    display: flex; flex-direction: row; align-items: center; gap: 12px; padding: 12px;
  }
  [data-preset="mini-horizontal-cards"] .media {
    flex: none; inline-size: clamp(58px, 8cqi, 88px); min-block-size: 0; aspect-ratio: 1; border-radius: .5rem;
  }
  [data-preset="mini-horizontal-cards"] .copy { align-self: center; padding: 0; }
  [data-preset="mini-horizontal-cards"] .media + .copy p { -webkit-line-clamp: 2; }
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
