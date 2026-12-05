import { html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { contentSectionStyles } from '../../shared/content-section-styles';
import { RihannaSection } from '../../shared/section';
import { enabled } from '../../shared/settings';
import { prepareIconFont } from './icons';
import { readStoreBenefits, type BenefitSettings } from './settings';
import { benefitStyles } from './styles';

const sectionLabel = { ar: 'مزايـــا المتجر', en: 'Store Benefits' };

export default class StoreBenefits extends RihannaSection<BenefitSettings> {
  static styles = [RihannaSection.styles, contentSectionStyles, benefitStyles];
  private iconsReady = false;

  private async handleIconStyles(event: Event) {
    if (this.iconsReady || !await prepareIconFont(event.currentTarget as HTMLLinkElement)) return;
    this.iconsReady = true;
    this.requestUpdate();
  }

  protected render() {
    const lang = this.language;
    const { benefits, title, description, layout, image } =
      readStoreBenefits(this.config, lang, this.ownerDocument.baseURI, this.failedImages);
    if (!benefits.length) return nothing;

    const cardClass = enabled(this.config?.glass_cards ?? false) ? 'card rb-glass-surface' : 'card';
    const cards = benefits.map(item => {
      const content = html`<span class="icon" aria-hidden="true">${item.image
        ? keyed(item.image.src, html`<img src=${item.image.src} alt="" width="64" height="64" loading="lazy"
            decoding="async" @error=${this.handleImageError}>`)
        : html`<i class=${this.iconsReady ? item.icon : nothing}></i>`}</span>
        ${title ? html`<h3 class="card-title">${item.title}</h3>` : html`<h2 class="card-title">${item.title}</h2>`}
        ${item.description ? html`<p>${item.description}</p>` : nothing}`;
      return html`<li>${item.href ? html`<a class=${cardClass} href=${item.href}>${content}</a>`
        : html`<div class=${cardClass}>${content}</div>`}</li>`;
    });

    return this.frame(html`
      ${benefits.some(item => !item.image) ? html`<link rel="stylesheet" crossorigin="anonymous"
        href="https://cdn.assets.salla.network/static/fonts/sallaicons.css" @load=${this.handleIconStyles}>` : nothing}
      <div class="benefits" data-layout=${layout} ?data-centered=${enabled(this.config?.center_header ?? false)}>
        ${title || description ? html`<header>
          ${title ? html`<h2>${title}</h2>` : nothing}${description ? html`<p>${description}</p>` : nothing}
        </header>` : nothing}
        <div class="layout">
          ${image ? html`<figure class="media">${keyed(image.src, html`
            <img src=${image.src} alt=${image.alt} width="960" height="720" loading="lazy" decoding="async"
              @error=${this.handleImageError}>`)}
          </figure>` : nothing}
          <ul class="items" role="list" data-count=${benefits.length}>${cards}</ul>
        </div>
      </div>`, title || sectionLabel[lang], { fullWidth: true });
  }
}
