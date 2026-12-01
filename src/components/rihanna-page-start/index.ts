import { css, html, nothing, svg, type PropertyValues } from 'lit';
import { languageAction, watchNativeLanguageControl } from '../../shared/language';
import { keyed } from 'lit/directives/keyed.js';
import { RihannaSection } from '../../shared/section';
import { openingLabels } from '../../shared/translations';
import { selected, translated, logoUrl, storeConfig, type LogoImage, type ActionSettings, type Choice } from '../../shared/settings';

type Switch = boolean | 'true' | 'false';
interface StartSettings extends ActionSettings {
  logo?: LogoImage;
  dark_logo?: LogoImage;
  logo_position?: Choice;
  show_button?: Switch;
  show_mode_toggle?: Switch;
  show_language_switch?: Switch;
  surface?: Choice;
}

const enabled = (value?: Switch) => value !== false && value !== 'false';

export default class PageStart extends RihannaSection<StartSettings> {
  static styles = [RihannaSection.styles, css`
    .inner { column-gap: clamp(.375rem, 1.5vw, 1.25rem); }
    [data-glass] { padding-block: .5rem; }
    [data-glass][data-mode="light"] { background: transparent; }
    [data-glass] .inner {
      border: 1px solid currentColor; border-radius: 1.25rem; padding-inline: clamp(.5rem, 2.5vw, 2rem);
    }
    [data-glass][data-mode="light"] .inner {
      border-color: color-mix(in srgb, var(--rb-heading) 18%, var(--rb-surface));
      background-color: var(--rb-surface);
    }
    @supports (backdrop-filter: blur(16px)) {
      [data-glass][data-mode="light"] .inner {
        background-image: linear-gradient(110deg, color-mix(in srgb, var(--rb-heading) 4%, transparent), transparent);
        backdrop-filter: blur(16px);
      }
    }
    [data-glass][data-mode="dark"] .inner {
      background: #1b1c21; border-color: rgb(0 0 0 / .28);
      box-shadow: inset 0 2px 5px rgb(0 0 0 / .4), 0 1px 0 rgb(255 255 255 / .07);
    }
    .brand-logo {
      display: block; inline-size: auto; block-size: clamp(52px, 6vw, 64px);
      max-inline-size: min(30%, 160px); object-fit: contain;
    }
    .actions, .utilities { gap: .25rem; }
    .utilities { display: flex; align-items: center; flex-wrap: wrap; }
    .centered {
      display: grid; inline-size: 100%; align-items: center; column-gap: inherit;
      grid-template-columns: minmax(0, 1fr) min(25%, 160px) minmax(0, 1fr);
    }
    .centered > .brand-logo { grid-area: 1 / 2; justify-self: center; max-inline-size: 100%; }
    .centered > .action { grid-area: 1 / 1; justify-self: start; min-inline-size: 0; }
    .centered > .utilities { grid-area: 1 / 3; justify-content: flex-end; }
    .action { padding-inline: clamp(.5rem, 2.5vw, 1.25rem); }
    .mode {
      display: inline-grid; place-items: center; flex: none; inline-size: 44px; block-size: 44px;
      padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--rb-copy); cursor: pointer;
    }
    .mode svg { inline-size: 18px; block-size: 18px; }
    @media (hover: hover) {
      .mode:hover { color: var(--rb-heading); background: color-mix(in srgb, var(--rb-heading) 8%, transparent); }
    }
  `];

  private readonly unavailableLogos = new Set<string>();

  connectedCallback() {
    super.connectedCallback();
    this.appearance.openings.add(this);
    watchNativeLanguageControl(this);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.appearance.openings.delete(this);
    if (!this.appearance.openings.size) this.setMode(undefined);
  }

  protected willUpdate(changes: PropertyValues) {
    if (changes.has('config')) this.unavailableLogos.clear();
  }

  private renderLogo() {
    const store = storeConfig();
    const src = [this.dark ? this.config?.dark_logo : undefined, this.config?.logo, store?.logo]
      .map(image => logoUrl(image, this.ownerDocument.baseURI))
      .find(url => url && !this.unavailableLogos.has(url));
    if (!src) return nothing;

    const alt = translated(store?.name, this.language) || openingLabels[this.language].storeLogo;
    return keyed(src, html`<img class="brand-logo" src=${src} alt=${alt} decoding="async"
      @error=${() => {
        this.unavailableLogos.add(src);
        this.requestUpdate();
      }}>`);
  }

  private renderUtilities() {
    const language = enabled(this.config?.show_language_switch) ? languageAction(this.ownerDocument, this.language) : nothing;
    const toggle = enabled(this.config?.show_mode_toggle);
    if (!toggle && language === nothing) return nothing;

    return html`<div class="utilities">${language}
      ${toggle ? html`<button class="mode" type="button" aria-label=${openingLabels[this.language].darkMode} aria-pressed=${String(this.dark)}
        @click=${() => this.setMode(this.dark ? 'light' : 'dark')}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          ${this.dark ? svg`<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>`
            : svg`<path d="M20.5 14A8.75 8.75 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/>`}
        </svg></button>` : nothing}
    </div>`;
  }

  protected render() {
    const logo = this.renderLogo();
    const action = enabled(this.config?.show_button) ? this.renderAction() : nothing;
    const utilities = this.renderUtilities();
    const hasActions = action !== nothing || utilities !== nothing;
    if (logo === nothing && !hasActions) return nothing;

    const centered = logo !== nothing && selected(this.config?.logo_position) === 'center';
    const content = centered
      ? html`<div class="centered">${action}${logo}${utilities}</div>`
      : html`${logo}${hasActions ? html`<div class="actions">${action}${utilities}</div>` : nothing}`;
    return this.frame(content, openingLabels[this.language].section,
      selected(this.config?.surface) === 'glass');
  }
}
