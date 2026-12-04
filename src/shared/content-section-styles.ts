import { css } from 'lit';

export const contentSectionStyles = css`
  :host { container-type: inline-size; }
  section { padding-block: clamp(1.5rem, 4.5cqi, 3.5rem); }
  h2 { margin: 0; color: var(--rb-heading); font-size: clamp(1.5rem, 3cqi, 2.5rem); line-height: 1.25; }
`;
