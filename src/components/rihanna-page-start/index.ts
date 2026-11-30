import { css, html, nothing, svg, type PropertyValues } from 'lit';
import { languageAction, watchNativeLanguageControl } from '../../shared/language';
import { keyed } from 'lit/directives/keyed.js';
import { RihannaSection } from '../../shared/section';
import type { DesignSettings } from '../../shared/page-design';
import { selected, translated, logoUrl, storeIdentity, type LogoImage, type ActionSettings, type Choice } from '../../shared/settings';

type Switch = boolean | 'true' | 'false';
interface StartSettings extends DesignSettings, ActionSettings {
  logo?: LogoImage;
  dark_logo?: LogoImage;
  show_mode_toggle?: Switch;
  show_language_switch?: Switch;
  surface?: Choice;
}

const enabled = (value?: Switch) => value !== false && value !== 'false';

export default class PageStart extends RihannaSection<StartSettings> {
  static styles = [RihannaSection.styles, css`
    .inner { column-gap: clamp(.375rem, 1.5vw, 1.25rem); }
    [data-glass] .inner { padding-inline: clamp(.5rem, 2.5vw, 2rem); }
    .brand-logo {
      display: block; inline-size: auto; block-size: clamp(52px, 6vw, 64px);
      max-inline-size: min(30%, 160px); object-fit: contain;
    }
    .actions { gap: .25rem; }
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
    this.publishDesign();
    watchNativeLanguageControl(this);
  }

  protected willUpdate(changes: PropertyValues) {
    if (changes.has('config')) {
      this.unavailableLogos.clear();
      if (this.isConnected) this.publishDesign();
    }
  }

  protected updated() {
    if (this.isConnected) this.page.syncCanvas(this.ownerDocument, this.dark);
  }

  private publishDesign() {
    this.page.providers.set(this, this.config ?? {});
    this.page.refresh();
  }

  private renderLogo() {
    const store = storeIdentity();
    const src = [this.dark ? this.config?.dark_logo : undefined, this.config?.logo, store?.logo]
      .map(image => logoUrl(image, this.ownerDocument.baseURI))
      .find(url => url && !this.unavailableLogos.has(url));
    if (!src) return nothing;

    const alt = translated(store?.name, this.language) || (this.language === 'ar' ? 'شعار المتجر' : 'Store logo');
    return keyed(src, html`<img class="brand-logo" src=${src} alt=${alt} decoding="async"
      @error=${() => {
        this.unavailableLogos.add(src);
        this.requestUpdate();
      }}>`);
  }

  protected render() {
    const ar = this.language === 'ar';
    const logo = this.renderLogo();
    const toggle = enabled(this.config?.show_mode_toggle);
    const language = enabled(this.config?.show_language_switch) ? languageAction(this.ownerDocument, this.language) : nothing;
    const action = this.action;
    if (logo === nothing && !toggle && language === nothing && action === nothing) return nothing;
    const modeLabel = ar ? 'الوضع الداكن' : 'Dark mode';
    return this.frame(html`
      ${logo}
      ${toggle || language !== nothing || action !== nothing ? html`<div class="actions">${action}${language}
        ${toggle ? html`<button class="mode" type="button" aria-label=${modeLabel} aria-pressed=${String(this.dark)}
          @click=${() => { this.page.mode = this.dark ? 'light' : 'dark'; this.page.refresh(); }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            ${this.dark ? svg`<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>`
              : svg`<path d="M20.5 14A8.75 8.75 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/>`}
          </svg></button>` : nothing}</div>` : nothing}
      `, ar ? 'بداية الصفحة' : 'Page introduction', selected(this.config?.surface) === 'glass');
  }
}
