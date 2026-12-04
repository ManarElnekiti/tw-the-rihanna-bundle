import { html, nothing, type PropertyValues } from 'lit';
import { contentSectionStyles } from '../../shared/content-section-styles';
import { RihannaSection } from '../../shared/section';
import { readProductFeatures, type ProductFeatureSettings } from './settings';
import { productFeatureStyles } from './styles';

export default class ProductFeatures extends RihannaSection<ProductFeatureSettings> {
  static styles = [RihannaSection.styles, contentSectionStyles, productFeatureStyles];
  private readonly failedImages = new Set<string>();

  protected willUpdate(changes: PropertyValues) {
    super.willUpdate(changes);
    if (changes.has('config')) this.failedImages.clear();
  }

  private imageFailed = (event: Event) => {
    const image = event.currentTarget as HTMLImageElement;
    this.failedImages.add(image.currentSrc || image.src);
    this.requestUpdate();
  };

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
          <img src=${image.src} alt=${image.alt} width="1200" height="1200" loading="lazy" decoding="async" @error=${this.imageFailed}>
        </figure>` : nothing}
        <ul class="features" role="list">
          ${features.map(feature => html`<li class="feature">
            ${feature.image ? html`<span class="feature-image">
              <img src=${feature.image.src} alt=${feature.image.alt} width="160" height="160" loading="lazy" decoding="async" @error=${this.imageFailed}>
            </span>` : nothing}
            ${feature.title || feature.description ? html`<div class="feature-copy">
              ${feature.title ? html`<h3>${feature.title}</h3>` : nothing}
              ${feature.description ? html`<p>${feature.description}</p>` : nothing}
            </div>` : nothing}
          </li>`)}
        </ul>
      </div>
    </div>`, title || (this.language === 'ar' ? 'مزايا المنتج' : 'Product features'), { fullWidth: true });
  }
}
