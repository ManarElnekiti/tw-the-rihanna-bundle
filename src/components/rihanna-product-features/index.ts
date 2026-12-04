import { html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { contentSectionStyles } from '../../shared/content-section-styles';
import { RihannaSection } from '../../shared/section';
import { productFeaturesLabel } from '../../shared/translations';
import { readProductFeatures, type ProductFeatureSettings } from './settings';
import { productFeatureStyles } from './styles';

export default class ProductFeatures extends RihannaSection<ProductFeatureSettings> {
  static styles = [RihannaSection.styles, contentSectionStyles, productFeatureStyles];

  private renderImage(image: { src: string; alt: string }, size: number) {
    return keyed(image.src, html`<img src=${image.src} alt=${image.alt} width=${size} height=${size}
      loading="lazy" decoding="async" @error=${this.handleImageError}>`);
  }

  protected render() {
    const { layout, focus, title, description, image, features } =
      readProductFeatures(this.config, this.language, this.ownerDocument.baseURI, this.failedImages);
    if (!features.length) return nothing;

    const action = this.primaryLink;
    return this.frame(html`<div class="product-features" data-layout=${layout} data-focus=${focus}>
      ${title || description || action ? html`<header>
        ${title ? html`<h2>${title}</h2>` : nothing}
        ${description ? html`<p>${description}</p>` : nothing}
        ${action ? this.renderAction(action) : nothing}
      </header>` : nothing}
      <div class="layout" ?data-flanked=${layout === 'centered-features' && image && features.length > 1}>
        ${image ? html`<figure class="product-image">
          ${this.renderImage(image, 1200)}
        </figure>` : nothing}
        <ul class="features" role="list">
          ${features.map(feature => html`<li class="feature">
            ${feature.image ? html`<span class="feature-image">
              ${this.renderImage(feature.image, 160)}
            </span>` : nothing}
            ${feature.title || feature.description ? html`<div class="feature-copy">
              ${feature.title ? html`<h3>${feature.title}</h3>` : nothing}
              ${feature.description ? html`<p>${feature.description}</p>` : nothing}
            </div>` : nothing}
          </li>`)}
        </ul>
      </div>
    </div>`, title || productFeaturesLabel[this.language], { fullWidth: true });
  }
}
