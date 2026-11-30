import { html, nothing, svg, type PropertyValues } from 'lit';
import { languageAction, watchNativeLanguageControl } from '../../shared/language';
import { keyed } from 'lit/directives/keyed.js';
import { RihannaSection } from '../../shared/section';
import type { DesignSettings } from '../../shared/page-design';
import { selected, translated, logoUrl, storeIdentity, type LogoImage, type ActionSettings, type Choice } from '../../shared/settings';

type Switch = boolean | 'true' | 'false';
interface StartSettings extends DesignSettings, ActionSettings {
  show_brand?: Switch;
  logo?: LogoImage;
  dark_logo?: LogoImage;
  show_mode_toggle?: Switch;
  show_language_switch?: Switch;
  surface?: Choice;
}

const enabled = (value?: Switch) => value !== false && value !== 'false';

export default class PageStart extends RihannaSection<StartSettings> {
  connectedCallback() {
    super.connectedCallback();
    this.publishDesign();
    watchNativeLanguageControl(this);
  }

  protected willUpdate(changes: PropertyValues) {
    if (changes.has('config') && this.isConnected) this.publishDesign();
  }

  protected updated() {
    if (this.isConnected) this.page.syncCanvas(this.ownerDocument, this.dark);
  }

  private publishDesign() {
    this.page.providers.set(this, this.config ?? {});
    this.page.refresh();
  }

  private renderBrand() {
    const store = storeIdentity();
    const name = translated(store?.name, this.language) || (this.language === 'ar' ? 'المتجر' : 'Store');
    const sources = [...new Set([this.dark ? this.config?.dark_logo : undefined, this.config?.logo, store?.logo]
      .map(src => logoUrl(src, this.ownerDocument.baseURI)).filter(Boolean))];
    return html`<div class="brand">
      ${sources.length ? keyed(sources.join('|'), html`<img src=${sources[0]} alt="" decoding="async"
        @error=${(event: Event) => {
          const img = event.currentTarget as HTMLImageElement;
          const next = sources[sources.indexOf(img.src) + 1];
          if (next) img.src = next;
          else img.hidden = true;
        }}>`) : nothing}<span>${name}</span></div>`;
  }

  protected render() {
    const ar = this.language === 'ar';
    const brand = enabled(this.config?.show_brand);
    const toggle = enabled(this.config?.show_mode_toggle);
    const language = enabled(this.config?.show_language_switch) ? languageAction(this.ownerDocument, this.language) : nothing;
    const action = this.action;
    if (!brand && !toggle && language === nothing && action === nothing) return nothing;
    const modeLabel = ar ? 'الوضع الداكن' : 'Dark mode';
    return this.frame(html`
      ${brand ? this.renderBrand() : nothing}
      ${toggle || language !== nothing || action !== nothing ? html`<div class="actions">${action}${language}
        ${toggle ? html`<button class="mode" type="button" aria-label=${modeLabel} aria-pressed=${String(this.dark)}
          @click=${() => { this.page.mode = this.dark ? 'light' : 'dark'; this.page.refresh(); }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            ${this.dark ? svg`<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>`
              : svg`<path d="M20.5 14A8.75 8.75 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/>`}
          </svg></button>` : nothing}</div>` : nothing}
      `, ar ? 'بداية الصفحة' : 'Page introduction', selected(this.config?.surface) === 'glass');
  }
}
