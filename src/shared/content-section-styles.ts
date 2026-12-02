import { css } from 'lit';

export const contentSectionStyles = css`
  :host { container-type: inline-size; }
  [data-mode="light"][data-glass] .inner { background-image: none; }
  .inner { display: block; padding-block: clamp(1.25rem, 4cqi, 3rem); }
  h2 { margin: 0; color: var(--rb-heading); font-size: clamp(1.5rem, 3cqi, 2.5rem); line-height: 1.25; }
`;
