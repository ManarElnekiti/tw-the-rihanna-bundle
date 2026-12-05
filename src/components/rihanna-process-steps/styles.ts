import { css } from 'lit';

export const processStepsStyles = css`
  .composition {
    --step-number-size: 2.75rem;
    --step-gap: 1.5rem;
    --line-clearance: .375rem;
    display: grid; grid-template-columns: minmax(0, 1fr);
    gap: clamp(1.25rem, 4cqi, 3rem); overflow-wrap: anywhere;
  }
  .section-header { display: grid; justify-items: start; align-content: start; gap: .75rem; }
  .section-header p { max-inline-size: 65ch; white-space: pre-line; }
  .steps {
    display: grid; gap: var(--step-gap); min-inline-size: 0;
    margin: 0; padding: 0; list-style: none;
  }
  .step {
    position: relative; display: grid; grid-template-columns: var(--step-number-size) minmax(0, 1fr);
    align-items: start; gap: 1rem; min-inline-size: 0;
  }
  .step-number {
    display: grid; place-items: center; inline-size: var(--step-number-size); block-size: var(--step-number-size);
    border: 1px solid var(--rb-panel-border); border-radius: 50%;
    background: var(--rb-surface);
    box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--rb-panel-border) 25%, transparent);
    color: var(--rb-heading); font-weight: 700; font-variant-numeric: tabular-nums;
  }
  .step-title { margin: 0; color: var(--rb-heading); font-size: clamp(1rem, 1.2cqi, 1.2rem); line-height: 1.5; }
  .step-description { margin-block-start: .5rem; font-size: .9375rem; line-height: 1.8; white-space: pre-line; }

  [data-layout="sequence"] .step:not(:last-child)::after {
    content: ''; position: absolute; pointer-events: none;
    inset-inline-start: calc((var(--step-number-size) - 1px) / 2);
    inset-block-start: calc(var(--step-number-size) + var(--line-clearance));
    inline-size: 1px;
    block-size: calc(100% - var(--step-number-size) + var(--step-gap) - 2 * var(--line-clearance));
    background-color: var(--rb-panel-border);
  }
  @container (min-width: 768px) {
    [data-layout="sequence"] .section-header { justify-items: center; text-align: center; }
    [data-layout="sequence"] .steps { grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); }
    [data-layout="sequence"] .step { display: flex; flex-direction: column; align-items: center; text-align: center; }
    [data-layout="sequence"] .step:not(:last-child)::after {
      inset-inline-start: calc(50% + var(--step-number-size) / 2 + var(--line-clearance));
      inset-block-start: calc((var(--step-number-size) - 1px) / 2);
      inline-size: calc(100% - var(--step-number-size) + var(--step-gap) - 2 * var(--line-clearance));
      block-size: 1px;
    }
  }

  .media { inline-size: 100%; aspect-ratio: 4 / 3; overflow: hidden; border-radius: 1.25rem; }
  .media img { display: block; inline-size: 100%; block-size: 100%; object-fit: cover; }
  [data-layout="image"] .steps { gap: 0; }
  [data-layout="image"] .step-number { border-radius: .75rem; }
  [data-layout="image"] .step + .step { padding-block-start: 1.25rem; }
  [data-layout="image"] .step:not(:last-child) { padding-block-end: 1.25rem; border-block-end: 1px solid var(--rb-panel-border); }
  @container (min-width: 1024px) {
    .composition[data-layout="image"] {
      grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr);
      column-gap: clamp(1.75rem, 4cqi, 3.5rem);
      align-items: start;
    }
    [data-layout="image"] .media { grid-column: 1; grid-row: 1; aspect-ratio: 4 / 5; max-block-size: 43.75rem; }
    [data-layout="image"]:has(.section-header) { grid-template-rows: auto 1fr; }
    [data-layout="image"]:has(.section-header) .media { grid-row: 1 / span 2; }
    [data-layout="image"] .section-header, [data-layout="image"] .steps { grid-column: 2; }
  }
`;
