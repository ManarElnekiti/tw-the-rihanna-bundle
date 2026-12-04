import { css } from 'lit';

export const testimonialStyles = css`
  .testimonials {
    display: grid; grid-template-columns: minmax(0, 1fr); gap: clamp(1.25rem, 4cqi, 3rem); overflow-wrap: anywhere;
    --rb-gap: 16px; --rail-gaps: 1; --rail-visible: calc(var(--rail-gaps) + .25);
  }
  header, .intro { display: grid; justify-items: start; }
  header { gap: 1rem; }
  .intro { gap: .5rem; }
  [data-centered] :is(header, .intro) { justify-items: center; text-align: center; }
  .intro p { max-inline-size: 65ch; white-space: pre-line; }
  ul { margin: 0; padding: 0; list-style: none; }
  .rb-slider:focus-visible { outline: 2px solid var(--rb-outline); outline-offset: 3px; }
  .card {
    display: flex; flex-direction: column; block-size: 100%; margin: 0;
    padding: clamp(1.25rem, 3cqi, 2.25rem);
    border: 1px solid var(--rb-panel-border); border-radius: 1.25rem; background: var(--rb-surface);
  }
  @supports (backdrop-filter: blur(16px)) {
    [data-glass-cards] .card {
      background: linear-gradient(145deg, color-mix(in srgb, var(--rb-heading) 5%, transparent), transparent 70%),
        color-mix(in srgb, var(--rb-surface) 72%, transparent);
      box-shadow: inset 0 1px 0 var(--rb-panel-border);
      backdrop-filter: blur(16px);
    }
  }
  .quote-mark { color: var(--rb-heading); font: 3rem/1 Georgia, serif; }
  blockquote { margin: 0 0 1.5rem; max-inline-size: 72ch; }
  blockquote p { font-size: clamp(1rem, 1.3cqi, 1.15rem); line-height: 1.85; white-space: pre-line; }
  figcaption { display: flex; align-items: center; gap: .75rem; margin-block-start: auto; }
  .avatar {
    display: grid; flex: none; place-items: center; overflow: hidden; border-radius: 50%;
    inline-size: 3rem; block-size: 3rem; color: var(--rb-icon);
    background: color-mix(in srgb, var(--rb-panel-border) 50%, var(--rb-surface));
  }
  .avatar img { inline-size: 100%; block-size: 100%; object-fit: cover; }
  .avatar svg { inline-size: 1.5rem; block-size: 1.5rem; }
  .attribution { display: grid; min-inline-size: 0; }
  .attribution strong { color: var(--rb-heading); line-height: 1.6; }
  .attribution span { font-size: .875rem; line-height: 1.7; }

  @container (min-width: 768px) { .testimonials { --rail-gaps: 2; } }
  @media (hover: hover) {
    @container (min-width: 1025px) { .testimonials { --rail-gaps: 3; } }
  }
  @container (min-width: 1400px) { .testimonials { --rail-gaps: 3; } }
`;
