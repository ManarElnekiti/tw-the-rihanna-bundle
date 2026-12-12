import { css, html, nothing } from 'lit';
import { RihannaSection } from '../../shared/section';
import { enabled, selected, storeConfig, optionalText, type ActionSettings, type Choice, type LogoImage, type Switch, type Translation } from '../../shared/settings';
import { closingLabels } from '../../shared/translations';
import { contactLink, importantLinks, type LinkSettings } from './links';

interface EndSettings extends ActionSettings, LinkSettings {
  message?: Translation;
  show_logo?: Switch;
  dark_logo?: LogoImage;
  contact_channel?: Choice;
}

const iconPaths = {
  link: 'M10 13.5a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-5.7-5.7l-1.8 1.8 M14 10.5a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 5.7 5.7l1.8-1.8',
  email: 'M4 5.5h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1Z M3.5 6.5l8.5 6 8.5-6',
  phone: 'M17.8 3.5h1.4a1.5 1.5 0 0 1 1.5 1.7c-.8 8.1-7.2 14.5-15.3 15.4a1.5 1.5 0 0 1-1.7-1.5v-2.6l4.3-1.8 1.8 2a13.5 13.5 0 0 0 7-7l-2-1.8 1.8-4.4Z',
  whatsapp: 'M4.4 16.7a9 9 0 1 1 3.2 3.1L3 21l1.4-4.3Z M8.6 7.6l1.3-.2 1.1 2.5-1.1 1.1a8.3 8.3 0 0 0 3.5 3.5l1.1-1.2 2.5 1.2-.3 1.3c-.3 1.2-1.5 1.4-2.7 1-3.7-1.2-6.1-3.7-7-6.9-.3-1.1.3-2.1 1.6-2.3Z',
};

function detailLink(icon: keyof typeof iconPaths, label: string, href: string) {
  return html`<a class=${icon === 'link' ? nothing : 'contact'} href=${href}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <path d=${iconPaths[icon]}></path>
    </svg><span>${label}</span>
  </a>`;
}

export default class PageEnd extends RihannaSection<EndSettings> {
  static styles = [RihannaSection.styles, css`
    .inner { display: grid; justify-content: stretch; gap: .75rem; padding-block: clamp(1.25rem, 3.5vw, 2.25rem); }
    .closing, .details { display: flex; align-items: center; flex-wrap: wrap; gap: .75rem 2rem; }
    .brand { display: grid; gap: .625rem; justify-items: start; max-inline-size: min(100%, 56ch); }
    .brand img { display: block; inline-size: auto; block-size: 3.5rem; max-inline-size: min(100%, 10rem); object-fit: contain; }
    .closing .action, .contact { margin-inline-start: auto; }
    .closing + .details { border-block-start: 1px solid var(--rb-panel-border); padding-block-start: .5rem; }
    nav { display: flex; flex-wrap: wrap; gap: 0 1.25rem; }
    .details a { display: inline-flex; align-items: center; gap: .45rem; min-block-size: 44px; max-inline-size: 100%;
      color: var(--rb-link); text-decoration: none; }
    .details svg { color: var(--rb-icon); flex: none; inline-size: 1.125rem; block-size: 1.125rem; }
    .details a:hover { color: var(--rb-accent); }
    @container (max-width: 36rem) {
      .closing, .details { flex-direction: column; align-items: flex-start; }
      .closing .action, .contact { margin-inline-start: 0; }
      .details { gap: 0; }
    }
    section { container-type: inline-size; }
  `];

  protected render() {
    const config = this.config;
    const store = storeConfig();
    const base = this.ownerDocument.baseURI;
    const lang = this.language;
    const labels = closingLabels[lang];
    const logo = enabled(config?.show_logo)
      ? this.renderStoreLogo(store, 'lazy', this.dark ? [config?.dark_logo] : []) : nothing;
    const message = optionalText(config?.message, lang, 'rihanna-page-end', 'message');
    const primary = this.primaryLink;
    const links = importantLinks(config, lang, base);
    const contact = contactLink(selected(config?.contact_channel), store, primary?.href);
    const hasBrand = logo !== nothing || message;
    const hasClosing = hasBrand || primary;
    if (!hasClosing && !links.length && !contact) return nothing;

    return this.frame(html`
      ${hasClosing ? html`<div class="closing">
        ${hasBrand ? html`<div class="brand">
          ${logo}
          ${message ? html`<p>${message}</p>` : nothing}
        </div>` : nothing}
        ${primary ? this.renderAction(primary) : nothing}
      </div>` : nothing}
      ${links.length || contact ? html`<div class="details">
        ${links.length ? html`<nav aria-label=${labels.links}>
          ${links.map(link => detailLink('link', link.label, link.href))}
        </nav>` : nothing}
        ${contact ? detailLink(contact.channel, labels[contact.channel], contact.href) : nothing}
      </div>` : nothing}
    `, labels.section);
  }
}
