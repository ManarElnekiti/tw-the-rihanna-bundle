import { css, html, nothing } from 'lit';

export const sliderChevron = html`<svg width="32" height="32" viewBox="0 0 32 32"
  aria-hidden="true" focusable="false" fill="currentColor">
  <path d="M11.438 22.479l6.125-6.125-6.125-6.125 1.875-1.875 8 8-8 8z"/>
</svg>`;

interface ArrowControl {
  label: string;
  available: boolean;
}

/** Discrete carousels can retain keyboard focus on the arrow at either endpoint. */
export function renderSliderArrows(id: string, controls: {
  previous: ArrowControl;
  next: ArrowControl;
  move: (step: number) => void;
  focusableEnds?: boolean;
}) {
  const arrow = (step: number, { label, available }: ArrowControl) => html`
    <button type="button" class="rb-slider-arrow" data-step=${step < 0 ? 'prev' : 'next'}
      aria-controls=${id} aria-label=${label} ?disabled=${!available && !controls.focusableEnds}
      aria-disabled=${controls.focusableEnds ? String(!available) : nothing}
      @click=${() => { if (available) controls.move(step); }}>${sliderChevron}</button>`;
  return html`<div class="rb-slider-arrows">${arrow(-1, controls.previous)}${arrow(1, controls.next)}</div>`;
}

/** Arrows shared by scrolling rails and the Hero Banner. */
export const sliderArrowStyles = css`
  .rb-slider-frame { position: relative; min-inline-size: 0; }
  .rb-slider-arrows {
    display: none;
    position: absolute;
    inset-inline: 12px;
    inset-block-start: 50%;
    transform: translateY(-50%);
    z-index: 2;
    justify-content: space-between;
    opacity: 0;
    pointer-events: none;
  }
  @container (min-width: 1024px) {
    .rb-slider-arrows { display: flex; }
  }
  .rb-slider-frame:is(:hover, :focus-within) .rb-slider-arrows { opacity: 1; }
  .rb-slider-frame:is(:hover, :focus-within) .rb-slider-arrow { pointer-events: auto; }
  .rb-slider-arrow {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    inline-size: 44px;
    block-size: 44px;
    padding: 0;
    border-radius: 50%;
    cursor: pointer;
    border: 1px solid color-mix(in srgb, var(--rb-icon) 35%, var(--rb-surface));
    color: var(--rb-icon); background: var(--rb-surface);
  }
  @supports (backdrop-filter: blur(12px)) {
    .rb-slider-arrow {
      background: color-mix(in srgb, var(--rb-surface) 90%, transparent);
      backdrop-filter: blur(12px);
    }
  }
  .rb-slider-arrow svg { inline-size: 22px; block-size: 22px; }
  .rb-slider-arrow:enabled:not([aria-disabled="true"]):is(:hover, :focus-visible) { color: var(--rb-accent); }
  .rb-slider-arrow:is(:disabled, [aria-disabled="true"]) { opacity: .35; cursor: default; }
  .rb-slider-arrow:dir(ltr)[data-step="prev"] svg,
  .rb-slider-arrow:dir(rtl)[data-step="next"] svg { transform: scaleX(-1); }
`;

/** A native scrolling rail. Each direct child is one slide. */
export const sliderStyles = css`
  ${sliderArrowStyles}
  .rb-slider {
    --rb-visible: min(var(--count), var(--rail-visible));
    --rb-gaps: min(calc(var(--count) - 1), var(--rail-gaps));
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: calc((100% - var(--rb-gaps) * var(--rb-gap)) / var(--rb-visible));
    gap: var(--rb-gap);
    overflow-x: auto;
    scrollbar-width: none;
    overscroll-behavior-inline: contain;
    scroll-snap-type: inline mandatory;
  }
  .rb-slider::-webkit-scrollbar { display: none; }
  .rb-slider > * {
    min-inline-size: 0;
    scroll-snap-align: start;
  }
  @media (prefers-reduced-motion: no-preference) {
    .rb-slider { scroll-behavior: smooth; }
  }
`;
