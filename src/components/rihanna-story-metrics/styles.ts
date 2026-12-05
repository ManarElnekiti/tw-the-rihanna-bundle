import { css } from 'lit';

export const storyMetricsStyles = css`
  .story-metrics {
    display: grid; align-items: center; grid-template-columns: minmax(0, 1fr);
    gap: clamp(1.75rem, 4cqi, 3.5rem); overflow-wrap: anywhere;
  }
  .copy { display: grid; justify-items: start; gap: .875rem; }
  .eyebrow { color: var(--rb-heading); font-size: .875rem; font-weight: 600; }
  .description { max-inline-size: 65ch; line-height: 1.85; white-space: pre-line; }
  [data-centered] .copy { justify-items: center; text-align: center; }
  .metrics {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: clamp(.625rem, 1.5cqi, 1rem); margin: 0;
  }
  .metrics[data-count="1"] { grid-template-columns: minmax(0, 1fr); }
  .metrics[data-count="3"] > :last-child { grid-column: 1 / -1; }
  .metric {
    display: flex; flex-direction: column; justify-content: center; gap: .375rem;
    padding: clamp(1rem, 2.5cqi, 1.875rem) .875rem; text-align: center;
    border: 1px solid var(--rb-panel-border); border-radius: 1.25rem; box-shadow: var(--rb-panel-inset-shadow);
  }
  [data-layout="metrics"]:not([data-centered]) .metric { text-align: start; }
  .metric dt { font-size: .9375rem; line-height: 1.7; }
  .metric dd {
    order: -1; margin: 0; color: var(--rb-heading); font-weight: 650;
    font-size: clamp(1.65rem, 3.5cqi, 2.75rem); line-height: 1.35; font-variant-numeric: tabular-nums;
  }
  .suffix { font-size: .65em; font-weight: 500; }
  .sr-only {
    position: absolute; inline-size: 1px; block-size: 1px; padding: 0; overflow: hidden;
    clip-path: inset(50%); white-space: nowrap;
  }
  .media { position: relative; margin: 0; }
  .media[data-paired] { margin-inline-end: .5rem; margin-block-end: .875rem; }
  .media img { display: block; block-size: auto; object-fit: cover; border-radius: 1.25rem; }
  .main-image { inline-size: 100%; aspect-ratio: 4 / 3; max-block-size: 32.5rem; }
  .secondary-image {
    position: absolute; inset-inline-end: -.5rem; inset-block-end: -.875rem;
    inline-size: 37%; aspect-ratio: 1; border: .25rem solid var(--rb-surface);
  }
  @container (width < 768px) {
    [data-mobile-centered] .copy { justify-items: center; text-align: center; }
  }
  @container (min-width: 768px) {
    [data-layout="story"]:has(.copy):has(.metrics) { grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); }
    [data-layout="composition"]:has(.copy) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    [data-layout="composition"] .media { order: -1; }
    [data-layout="composition"] .metrics { grid-column: 1 / -1; }
    .story-metrics:not([data-layout="story"]) .metrics[data-count="3"] { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .story-metrics:not([data-layout="story"]) .metrics[data-count="3"] > :last-child { grid-column: auto; }
    .story-metrics:not([data-layout="story"]) .metrics[data-count="4"] { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  }
`;
