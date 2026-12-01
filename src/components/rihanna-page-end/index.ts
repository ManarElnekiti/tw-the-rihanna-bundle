import { css, html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { RihannaSection } from '../../shared/section';
import { logoUrl, selected, storeConfig, translated, type ActionSettings, type Choice, type Translation } from '../../shared/settings';
import { closingLabels } from '../../shared/translations';
import { contactLink, importantLinks, type LinkSettings } from './links';

interface EndSettings extends ActionSettings, LinkSettings {
  message?: Translation;
  show_logo?: boolean | 'true' | 'false';
  contact_channel?: Choice;
}

export default class PageEnd extends RihannaSection<EndSettings> {
  static styles = [RihannaSection.styles, css`
    .inner { display: grid; justify-content: stretch; gap: .75rem; padding-block: clamp(1rem, 3vw, 2rem); }
    .closing, .details { display: flex; align-items: center; flex-wrap: wrap; gap: .75rem 2rem; }
    .brand { display: grid; gap: .625rem; justify-items: start; max-inline-size: min(100%, 56ch); }
    .brand img { display: block; inline-size: auto; block-size: 3.5rem; max-inline-size: min(100%, 10rem); object-fit: contain; }
    .closing .action, .contact { margin-inline-start: auto; }
    .closing + .details { border-block-start: 1px solid color-mix(in srgb, var(--rb-copy) 24%, transparent); padding-block-start: .5rem; }
    nav { display: flex; flex-wrap: wrap; gap: 0 1.25rem; }
    .details a { display: inline-flex; align-items: center; min-block-size: 44px; max-inline-size: 100%;
      color: var(--rb-copy); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: .24em; }
    .details a:hover { color: var(--rb-heading); }
    @container (max-width: 36rem) {
      .closing { flex-direction: column; align-items: stretch; }
      .closing .action { inline-size: 100%; }
      .details { flex-direction: column; align-items: flex-start; gap: 0; }
      .contact { margin-inline-start: 0; }
    }
    section { container-type: inline-size; }
  `];

  private failedLogo = '';

  protected render() {
    const config = this.config;
    const store = storeConfig();
    const base = this.ownerDocument.baseURI;
    const lang = this.language;
    const labels = closingLabels[lang];
    const src = logoUrl(store?.logo, base);
    const showLogo = config?.show_logo !== false && config?.show_logo !== 'false' && src && src !== this.failedLogo;
    const message = translated(config?.message, lang);
    const primary = this.primaryLink;
    const links = importantLinks(config, lang, base);
    const contact = contactLink(selected(config?.contact_channel), store, primary?.href);
    const hasBrand = showLogo || message;
    const hasClosing = hasBrand || primary;
    if (!hasClosing && !links.length && !contact) return nothing;

    return this.frame(html`
      ${hasClosing ? html`<div class="closing">
        ${hasBrand ? html`<div class="brand">
          ${showLogo ? keyed(src, html`<img src=${src} alt=${translated(store?.name, lang) || labels.storeLogo}
            loading="lazy" decoding="async" @error=${() => { this.failedLogo = src; this.requestUpdate(); }}>`) : nothing}
          ${message ? html`<p>${message}</p>` : nothing}
        </div>` : nothing}
        ${primary ? this.renderAction(primary) : nothing}
      </div>` : nothing}
      ${links.length || contact ? html`<div class="details">
        ${links.length ? html`<nav aria-label=${labels.links}>
          ${links.map(link => html`<a href=${link.href}>${link.label}</a>`)}
        </nav>` : nothing}
        ${contact ? html`<a class="contact" href=${contact.href}>${labels[contact.channel]}</a>` : nothing}
      </div>` : nothing}
    `, labels.section);
  }
}
