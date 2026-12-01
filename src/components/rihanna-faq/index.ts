import { css, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { RihannaSection } from '../../shared/section';
import { enabled, selected, translated, type ActionSettings, type Choice, type Switch, type Translation } from '../../shared/settings';
import { readQuestions } from './questions';

interface FaqSettings extends ActionSettings {
  title?: Translation;
  description?: Translation;
  questions?: unknown;
  preset?: Choice;
  center_header?: Switch;
  open_first?: Switch;
  show_button?: Switch;
  section_background_mode?: Choice;
}

export default class RihannaFaq extends RihannaSection<FaqSettings> {
  static styles = [RihannaSection.styles, css`
    :host { container-type: inline-size; }
    .inner { display: block; padding-block: clamp(1.25rem, 4cqi, 3rem); }
    .faq, .questions, .column, header, .copy { display: grid; align-content: start; min-inline-size: 0; }
    .faq { gap: clamp(1.25rem, 4cqi, 3rem); }
    header { justify-items: start; align-self: start; gap: 1rem; }
    .copy { gap: .5rem; }
    h2 { margin: 0; color: var(--rb-heading); font-size: clamp(1.5rem, 3cqi, 2.5rem); line-height: 1.25; }
    .copy p, .answer { white-space: pre-line; }
    [data-centered] header { justify-items: center; text-align: center; }
    .questions, .column { gap: .65rem; }
    .questions { align-items: start; }
    details { min-inline-size: 0; border: 1px solid color-mix(in srgb, var(--rb-heading) 18%, transparent); border-radius: 1.25rem; }
    summary { display: flex; align-items: center; justify-content: space-between; gap: 1rem; cursor: pointer;
      list-style: none; min-block-size: 3.5rem; padding: .8rem 1.2rem; border-radius: inherit;
      color: var(--rb-heading); font-weight: 600; line-height: 1.5; }
    summary::-webkit-details-marker { display: none; }
    summary:focus-visible { outline: 2px solid var(--rb-outline); outline-offset: 2px; }
    .indicator { position: relative; flex: 0 0 1rem; block-size: 1rem; color: var(--rb-heading); }
    .indicator::before, .indicator::after { content: ''; position: absolute; inset: calc(50% - 1px) 0 auto;
      block-size: 2px; border-radius: 1px; background: currentColor; }
    details:not([open]) .indicator::after { transform: rotate(90deg); }
    .answer { padding: 0 1.2rem 1rem; line-height: 1.85; }
    [data-mode="light"]:not([data-glass]):has(.transparent) { background: transparent; }
    @supports (backdrop-filter: blur(16px)) {
      [data-mode="light"][data-glass]:has(.transparent) .inner { background-color: color-mix(in srgb, var(--rb-surface) 72%, transparent); }
    }
    [data-mode="light"]:not([data-glass]):has(.gradient), [data-mode="light"][data-glass]:has(.gradient) .inner {
      background-image: linear-gradient(135deg, transparent 35%, color-mix(in srgb, var(--rb-heading) 9%, transparent));
    }
    @container (min-width: 48rem) {
      [data-layout="split"]:has(header) { grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); }
      [data-layout="columns"] .questions:has(.column + .column) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .faq:not([data-layout="split"], [data-centered]) header { display: flex; justify-content: space-between; align-items: center; }
      header .action { max-inline-size: min(100%, 32ch); }
    }
    @media (prefers-reduced-motion: no-preference) {
      @supports (interpolate-size: allow-keywords) and selector(details::details-content) {
        details::details-content { interpolate-size: allow-keywords; block-size: 0; overflow: clip;
          transition: block-size 180ms ease-out, content-visibility 180ms allow-discrete; }
        details[open]::details-content { block-size: auto; }
      }
    }
  `];

  render() {
    const config = this.config ?? {};
    const items = readQuestions(config.questions, this.language);
    if (!items.length) return nothing;

    const title = translated(config.title, this.language);
    const description = translated(config.description, this.language);
    const action = enabled(config.show_button ?? false) ? this.renderAction() : nothing;
    const layout = selected(config.preset) || 'split';
    const surface = config.surface ?? 'glass';
    const background = selected(config.section_background_mode) || 'transparent';
    const openFirst = enabled(config.open_first);
    const panels = items.map(({ question, answer }, i) => html`
      <details class=${selected(surface) === 'glass' ? nothing : 'glass-panel'} name="questions" ?open=${openFirst && i === 0}>
        <summary><span>${question}</span><span class="indicator" aria-hidden="true"></span></summary>
        <p class="answer">${answer}</p>
      </details>`);
    const middle = Math.ceil(panels.length / 2);
    const columns = layout === 'columns' && panels.length > 1 ? [panels.slice(0, middle), panels.slice(middle)] : [panels];
    const design = { ...config, surface, section_light_background: background === 'transparent' ? undefined : config.section_light_background };

    return this.frame(html`<div class=${'faq ' + background} data-layout=${layout} ?data-centered=${enabled(config.center_header ?? false)}>
      ${title || description || action !== nothing ? html`<header>
        ${title || description ? html`<div class="copy">${title ? html`<h2>${title}</h2>` : nothing}
          ${description ? html`<p>${description}</p>` : nothing}</div>` : nothing}
        ${action}
      </header>` : nothing}
      ${keyed(JSON.stringify([layout, openFirst, items.map(item => item.question)]), html`
        <div class="questions">${columns.map(column => html`<div class="column">${column}</div>`)}</div>`)}
    </div>`, title || (this.language === 'ar' ? 'الأسئلة الشائعة' : 'Frequently asked questions'), design);
  }
}
