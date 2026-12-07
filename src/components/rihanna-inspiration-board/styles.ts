import { css } from 'lit';

export const inspirationBoardStyles = css`
  .board {
    --tile-gap: clamp(.75rem, 1.55cqi, 1.5rem);
    --tile-radius: clamp(1.4rem, 3.6cqi, 3.75rem);
    --tile-pad: clamp(1rem, 2.65cqi, 2.75rem);
    display: grid; gap: var(--tile-gap); min-inline-size: 0;
  }
  .tile {
    position: relative; isolation: isolate; overflow: hidden;
    min-inline-size: 0; display: flex; flex-direction: column; justify-content: center;
    border-radius: var(--tile-radius); padding: var(--tile-pad);
    color: var(--rb-copy); background: color-mix(in srgb, #a58b79 18%, var(--rb-surface));
    text-align: start; text-decoration: none; overflow-wrap: anywhere;
  }
  .tile :is(h2, h3, p) { margin: 0; }
  .tile h3 { color: var(--rb-heading); font-size: clamp(1.1rem, 1.65cqi, 1.65rem); line-height: 1.4; }
  .photo-img { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; display: block; object-fit: cover; }
  [data-slot="intro"] { gap: .6rem; }
  .eyebrow { font-size: clamp(.8rem, 1.12cqi, 1.1rem); line-height: 1.5; }
  .eyebrow:lang(en) { letter-spacing: .14em; }
  [data-slot="feature"] { justify-content: flex-end; padding: 0; }
  [data-slot="feature"] .caption { position: relative; padding: var(--tile-pad); }
  [data-slot="feature"][data-media] .caption {
    color: #fff; background: linear-gradient(to top, rgb(0 0 0 / 72%), rgb(0 0 0 / 58%) calc(100% - 1rem), transparent);
  }
  [data-slot="story"] {
    flex-direction: row; align-items: center; justify-content: flex-start; gap: clamp(.65rem, 1.5cqi, 1.5rem);
    background: color-mix(in srgb, #b09c77 18%, var(--rb-surface));
  }
  .thumb {
    flex: none; inline-size: min(36%, 8rem); aspect-ratio: 1; object-fit: cover;
    border-radius: 32%; display: block;
  }
  .story-copy { display: grid; gap: .55rem; min-inline-size: 0; }
  .story-link { display: inline-flex; align-items: center; gap: .4em; color: var(--rb-link); }
  [data-slot="offer"] {
    justify-content: flex-end; gap: .6rem;
    background: linear-gradient(145deg, #4c4046, #30292c); color: #fff;
  }
  .offer-value { font-size: clamp(2.1rem, 3.4cqi, 3.75rem); font-weight: 750; line-height: 1.15; }
  .offer-caption { font-size: clamp(.95rem, 1.2cqi, 1.2rem); line-height: 1.55; }
  a.tile:focus-visible::after {
    content: ''; position: absolute; inset: 4px; border: 2px solid white; border-radius: inherit;
    outline: 2px solid #25252a; pointer-events: none;
  }

  @container (width < 768px) {
    .board {
      grid-auto-flow: column; grid-auto-columns: min(85%, 24rem);
      overflow-x: auto; overscroll-behavior-inline: contain; scroll-snap-type: inline mandatory;
      scrollbar-width: thin;
    }
    .board:has(> :only-child) { grid-auto-columns: 100%; }
    .tile { min-block-size: clamp(14rem, 68cqi, 23rem); scroll-snap-align: start; }
  }
  @container (min-width: 768px) {
    .board:not([data-complete]) { display: flex; flex-wrap: wrap; }
    .board:not([data-complete]) > .tile {
      flex: 1 1 clamp(13rem, 26%, 26rem); min-block-size: clamp(13rem, 22cqi, 20rem);
    }
    .board[data-complete] {
      /* The narrow middle track leaves a wider gutter between the two groups. */
      grid-template-columns: minmax(0, 18fr) minmax(0, 28fr) minmax(0, .8fr) minmax(0, 28fr) minmax(0, 18fr);
      grid-template-rows: minmax(clamp(9rem, 20.7cqi, 24rem), auto) minmax(clamp(4rem, 9.6cqi, 11rem), auto) minmax(clamp(9rem, 20.7cqi, 24rem), auto);
      grid-template-areas:
        "intro  intro  . feature offer"
        "outer  inner  . feature tall"
        "outer  inner  . story   tall";
    }
    .board[data-complete] > [data-slot="intro"] { grid-area: intro; }
    .board[data-complete] > [data-slot="feature"] { grid-area: feature; }
    .board[data-complete] > [data-slot="story"] { grid-area: story; }
    .board[data-complete] > [data-slot="offer"] { grid-area: offer; }
    .board[data-complete] > [data-slot="photo-1"] { grid-area: inner; }
    .board[data-complete] > [data-slot="photo-2"] { grid-area: outer; }
    .board[data-complete] > [data-slot="photo-3"] { grid-area: tall; }
  }
`;
