import { css, html, nothing, svg } from 'lit';
import { languageAction, watchNativeLanguageControl } from '../../shared/language';
import { RihannaSection } from '../../shared/section';
import { openingLabels } from '../../shared/translations';
import { enabled, selected, storeConfig, type ActionSettings, type Choice, type LogoImage, type Switch } from '../../shared/settings';

interface StartSettings extends ActionSettings {
  logo?: LogoImage;
  dark_logo?: LogoImage;
  logo_position?: Choice;
  show_button?: Switch;
  show_mode_toggle?: Switch;
  show_language_switch?: Switch;
}

export default class PageStart extends RihannaSection<StartSettings> {
  static styles = [RihannaSection.styles, css`
    .inner { column-gap: clamp(.375rem, 1.5vw, 1.25rem); }
    .brand-logo {
      display: block; inline-size: auto; block-size: clamp(52px, 6vw, 64px);
      max-inline-size: 100%; object-fit: contain;
    }
    .inner > :is(.brand-link, .brand-logo) { max-inline-size: min(30%, 160px); }
    .actions, .utilities { display: flex; align-items: center; flex-wrap: wrap; gap: .25rem; }
    .actions { max-inline-size: 100%; margin-inline-start: auto; }
    .centered {
      display: grid; inline-size: 100%; align-items: center; column-gap: inherit;
      grid-template-columns: minmax(0, 1fr) min(25%, 160px) minmax(0, 1fr);
    }
    .centered > :is(.brand-link, .brand-logo) { grid-area: 1 / 2; justify-self: center; }
    .centered > .action { grid-area: 1 / 1; justify-self: start; min-inline-size: 0; }
    .centered > .utilities { grid-area: 1 / 3; justify-content: flex-end; }
    .action { padding-inline: clamp(.5rem, 2.5vw, 1.25rem); }
    @media (max-width: 40rem) {
      .brand-logo { block-size: 58px; }
      .inner > :is(.brand-link, .brand-logo) { max-inline-size: min(34%, 160px); }
      .centered { grid-template-columns: minmax(0, 1fr) min(29%, 160px) minmax(0, 1fr); }
      .utilities { column-gap: 0; }
      .action { font-size: .875rem; }
    }
    .mode {
      display: inline-grid; place-items: center; flex: none; inline-size: 44px; block-size: 44px;
      padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--rb-icon); cursor: pointer;
    }
    .mode svg { inline-size: 18px; block-size: 18px; }
    @media (hover: hover) {
      .mode:hover { background: color-mix(in srgb, currentColor 8%, transparent); }
    }
  `];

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
    const logo = this.renderStoreLogo(storeConfig(), 'eager', [
      this.dark ? this.config?.dark_logo : undefined, this.config?.logo,
    ]);
    const action = enabled(this.config?.show_button) ? this.renderAction() : nothing;
    const utilities = this.renderUtilities();
    const hasActions = action !== nothing || utilities !== nothing;
    if (logo === nothing && !hasActions) return nothing;

    const centered = logo !== nothing && selected(this.config?.logo_position) === 'center';
    const content = centered
      ? html`<div class="centered">${action}${logo}${utilities}</div>`
      : html`${logo}${hasActions ? html`<div class="actions">${action}${utilities}</div>` : nothing}`;
    // The original opening palette stored its icon color under section_text_color.
    return this.frame(content, openingLabels[this.language].section, {
      design: { ...this.config, section_icon_color: this.config?.section_text_color },
    });
  }
}
