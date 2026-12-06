import { css } from 'lit';

export const collectionHotspotStyles = css`
  /* Leave room for the touch target of a dot centered on the edge of a photo. */
  section { padding-inline: clamp(22px, 4%, 3rem); }
  .collection, .layout, header {
    display: grid; grid-template-columns: minmax(0, 1fr); min-inline-size: 0;
  }
  .collection { gap: clamp(22px, 2.5cqi, 2rem); overflow-wrap: anywhere; }
  header { gap: .5rem; }
  header p, .answer { white-space: pre-line; }
  .layout { align-items: center; gap: clamp(22px, 2.5cqi, 2rem); }
  .photo, .points { margin: 0; min-inline-size: 0; }
  .image-stage { position: relative; isolation: isolate; }
  .image-stage img { display: block; inline-size: 100%; block-size: auto; border-radius: 1rem; }
  .dot {
    position: absolute;
    /* Photo coordinates always start at the physical top-left, including in RTL. */
    left: var(--x); top: var(--y);
    transform: translate(-50%, -50%);
    display: grid; place-items: center;
    width: 44px; height: 44px;
    border: 0; border-radius: 50%; padding: 0; background: transparent; cursor: pointer;
  }
  .dot::before, .dot::after { content: ''; grid-area: 1 / 1; border-radius: 50%; }
  .dot::before {
    width: 1.75rem; height: 1.75rem;
    background: rgb(28 25 27 / 60%); border: 1px solid rgb(255 255 255 / 75%);
  }
  .dot::after {
    width: .625rem; height: .625rem; background: white; box-shadow: 0 0 0 1px rgb(0 0 0 / 15%);
  }
  .dot[aria-pressed='true']::before {
    box-shadow: 0 0 0 2px white, 0 0 0 4px var(--rb-icon);
  }
  .dot:focus-visible {
    z-index: 1; outline: 2px solid white; outline-offset: -3px;
    box-shadow: 0 0 0 2px #242124;
  }
  .points { padding: 0; list-style: none; border-block-start: 1px solid var(--rb-panel-border); }
  [data-mode='dark'] .points { --selected-tint: 13%; }
  .points li { border-block-end: 1px solid var(--rb-panel-border); }
  .points li:has(.row[aria-expanded='true']) {
    background: color-mix(in srgb, var(--rb-icon) var(--selected-tint, 8%), var(--rb-surface));
  }
  .row {
    display: flex; align-items: center; justify-content: space-between; gap: 1rem;
    inline-size: 100%; min-block-size: 3.25rem; border: 0;
    padding: .875rem clamp(.75rem, 1.6cqi, 1.25rem);
    background: transparent; color: var(--rb-heading); font: inherit;
    font-weight: 650; line-height: 1.5; text-align: start; cursor: pointer;
  }
  .row:focus-visible { outline-offset: -3px; }
  .indicator { position: relative; flex: 0 0 1rem; block-size: 1rem; color: var(--rb-icon); }
  .indicator::before, .indicator::after {
    content: ''; position: absolute; inset: calc(50% - 1px) 0 auto;
    height: 2px; border-radius: 1px; background: currentColor;
  }
  .row[aria-expanded='false'] .indicator::after { transform: rotate(90deg); }
  .answer { padding: 0 clamp(.75rem, 1.6cqi, 1.25rem) 1rem; line-height: 1.75; }
  @container (min-width: 48rem) {
    .layout:has(.photo):has(.points) { grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr); }
    .dot::before { width: 2rem; height: 2rem; }
    .dot::after { width: .75rem; height: .75rem; }
  }
  @media (forced-colors: active) {
    .dot::before { background: ButtonFace; border-color: ButtonText; }
    .dot::after { background: ButtonText; }
    .dot[aria-pressed='true']::before { outline: 3px solid Highlight; outline-offset: 2px; }
    .indicator::before, .indicator::after { background: ButtonText; }
  }
`;
