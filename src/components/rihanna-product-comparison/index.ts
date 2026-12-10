import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from 'lit/directives/style-map.js';
import { catalogDisplayStyles, renderCatalogPrice, reviewCount } from '../../shared/catalog-display';
import { loadCatalogProduct, type CatalogProduct } from '../../shared/catalog-product';
import { contentSectionStyles } from '../../shared/content-section-styles';
import { RihannaSection } from '../../shared/section';
import type { Language } from '../../shared/settings';
import { comparisonPalette, comparisonTitle, readComparison, type ComparisonSettings } from './settings';
import { comparisonStyles } from './styles';

const labels = {
  ar: { product: 'المنتج', price: 'السعر', regular: 'السعر قبل الخصم', rating: 'التقييم', missing: 'غير مذكور', view: 'عرض المنتج', featured: 'منتج مميز', item: 'بند المقارنة' },
  en: { product: 'Product', price: 'Price', regular: 'Original price', rating: 'Rating', missing: 'Not provided', view: 'View product', featured: 'Featured product', item: 'Comparison item' },
};

interface CatalogEntry {
  product?: CatalogProduct;
  failed?: boolean;
}

interface ProductColumn {
  id: number;
  product: CatalogProduct;
  values: string[];
}
type Attributes = ReturnType<typeof readComparison>['attributes'];

export default class ProductComparison extends RihannaSection<ComparisonSettings> {
  static styles = [RihannaSection.styles, contentSectionStyles, catalogDisplayStyles, comparisonStyles];
  private comparison!: ReturnType<typeof readComparison>;
  private readonly catalog = new Map<number, CatalogEntry>();
  private catalogLanguage?: Language;

  protected willUpdate(changes: PropertyValues) {
    super.willUpdate(changes);
    const lang = this.language;
    this.comparison = readComparison(this.config, lang);
    const { columns } = this.comparison;
    if (!this.isConnected || columns.length < 2) {
      this.catalog.clear();
      return;
    }
    if (this.catalogLanguage !== lang) this.catalog.clear();
    this.catalogLanguage = lang;
    for (const [id, entry] of this.catalog) {
      if (!columns.some(column => column.id === id) || (entry.failed && changes.has('config'))) this.catalog.delete(id);
    }
    for (const { id } of columns) {
      if (this.catalog.has(id)) continue;
      const entry: CatalogEntry = {};
      this.catalog.set(id, entry);
      void loadCatalogProduct(id, lang, this.ownerDocument.baseURI).then(product => {
        // A picker edit, language switch or disconnect may have replaced this request.
        if (this.catalog.get(id) !== entry) return;
        entry.product = product;
        entry.failed = !product;
        if (product) this.requestUpdate();
      });
    }
  }

  disconnectedCallback() {
    this.catalog.clear();
    super.disconnectedCallback();
  }

  private revealFocusedProduct(event: FocusEvent) {
    const link = event.currentTarget as HTMLAnchorElement;
    if (link.matches(':focus-visible')) link.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  }

  private renderProductHeader(product: CatalogProduct) {
    const classic = this.comparison.layout === 'classic';
    const image = product.image && !this.failedImages.has(product.image)
      ? keyed(product.image, html`<img class="product-image" src=${product.image} alt="" width="360" height="360"
          loading="lazy" decoding="async" @error=${this.handleImageError}>`) : nothing;
    return html`<a class="product-link" href=${product.url} @focus=${this.revealFocusedProduct}>
      ${classic ? image : html`<span class="photo">${image === nothing
        ? html`<svg class="photo-placeholder" aria-hidden="true" width="32" height="32" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="3"/>
            <circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 7"/></svg>` : image}</span>`}
      <span class="product-name">${product.name}</span>
    </a>
    ${!classic && (product.price || product.rating) ? html`<div class="product-meta">
      ${this.renderPrice(product)}${this.renderRating(product)}
    </div>` : nothing}`;
  }

  private renderPrice(product: CatalogProduct) {
    if (!product.price) return;
    const lang = this.language;
    return html`<div class="price-line"><bdi class="price">${renderCatalogPrice(product.price, lang)}</bdi>
      ${product.regularPrice ? html`<s class="regular"><span class="sr-only">${labels[lang].regular} </span>
        <bdi>${renderCatalogPrice(product.regularPrice, lang)}</bdi></s>` : nothing}</div>`;
  }

  private renderRating(product: CatalogProduct) {
    if (!product.rating) return;
    const lang = this.language;
    const { value, count } = product.rating;
    const { layout } = this.comparison;
    const classic = layout === 'classic';
    return html`<span class="rating">${layout === 'editorial'
      ? html`<span class="rating-stars" aria-hidden="true" style=${styleMap({ '--star-fill': `${value * 20}%` })}>★★★★★</span>`
      : html`<span class="rating-star" aria-hidden="true">★</span>`}
      <bdi dir="ltr">${value.toLocaleString(lang)}<span class=${classic ? nothing : 'sr-only'}> / ${(5).toLocaleString(lang)}</span></bdi>
      <span class=${classic ? nothing : 'sr-only'}>(${reviewCount(count, lang)})</span>
    </span>`;
  }

  private renderProductAction(product: CatalogProduct) {
    const lang = this.language, label = labels[lang].view;
    return html`<a class="action" href=${product.url} aria-label=${`${label} – ${product.name}`}
      @focus=${this.revealFocusedProduct}>${label}${this.comparison.layout === 'cards' ? html`<span class="action-arrow"
        aria-hidden="true">${lang === 'ar' ? '←' : '→'}</span>` : nothing}</a>`;
  }

  private missingValue() {
    return html`<span aria-hidden="true">—</span><span class="sr-only">${labels[this.language].missing}</span>`;
  }

  private itemLabel(index: number) {
    const lang = this.language;
    return `${labels[lang].item} ${(index + 1).toLocaleString(lang)}`;
  }

  private renderTable(columns: ProductColumn[], attributes: Attributes, classic: boolean) {
    const words = labels[this.language];
    const hasLabels = attributes.some(({ label }) => Boolean(label));
    const row = (label: string, values: (string | TemplateResult | undefined)[], hideLabel = false) => values.some(Boolean)
      ? html`<tr>
          ${hasLabels ? html`<th scope="row"><span class=${hideLabel ? 'sr-only' : nothing}>${label}</span></th>` : nothing}
          ${values.map(value => html`<td>${hasLabels ? nothing : html`<span class="sr-only">${label} </span>`}${value || this.missingValue()}</td>`)}
        </tr>` : nothing;
    return html`<div class="table-panel"><div class="table-scroll" ?data-row-labels=${hasLabels} role="region" aria-labelledby="comparison-title" tabindex="0">
      <table aria-labelledby="comparison-title" style=${styleMap({ '--product-count': String(columns.length) })}>
        ${hasLabels ? html`<colgroup><col class="label-column"><col span=${columns.length}></colgroup>` : nothing}
        <thead><tr>
          ${hasLabels ? html`<th scope="col"><span class=${classic ? nothing : 'sr-only'}>${words.product}</span></th>` : nothing}
          ${repeat(columns, column => column.id, ({ product }) =>
            html`<th scope="col" abbr=${product.name}>${this.renderProductHeader(product)}</th>`)}
        </tr></thead>
        <tbody>
          ${classic ? row(words.price, columns.map(({ product }) => this.renderPrice(product))) : nothing}
          ${classic ? row(words.rating, columns.map(({ product }) => this.renderRating(product))) : nothing}
          ${attributes.map(({ label, index }) => row(
            label || this.itemLabel(index), columns.map(column => column.values[index]), !label,
          ))}
        </tbody>
        <tfoot><tr>
          ${hasLabels ? html`<th scope="row"><span class="sr-only">${words.view}</span></th>` : nothing}
          ${repeat(columns, column => column.id, ({ product }) => html`<td>${this.renderProductAction(product)}</td>`)}
        </tr></tfoot>
      </table>
    </div></div>`;
  }

  private renderCards(columns: ProductColumn[], attributes: Attributes) {
    const { centerCardValues, featuredProductId } = this.comparison;
    return html`<div class="cards-scroll" role="region" aria-labelledby="comparison-title" tabindex="0"
      style=${styleMap({ '--product-count': String(columns.length), '--card-rows': String(attributes.length + 2) })}>
      ${repeat(columns, column => column.id, ({ id, product, values }) => html`
        <article class="compare-card" ?data-featured=${id === featuredProductId} aria-label=${product.name}>
          <header class="card-header">
            ${id === featuredProductId ? html`<span class="sr-only">${labels[this.language].featured}</span>` : nothing}
            ${this.renderProductHeader(product)}
          </header>
          ${attributes.length ? html`<dl class="card-specs" ?data-centered=${centerCardValues}>
            ${attributes.map(({ index, label }) => html`<div class="spec-pair" ?data-unlabeled=${!label}>
              <dt class=${label ? nothing : 'sr-only'}>${label || this.itemLabel(index)}</dt>
              <dd>${values[index] || this.missingValue()}</dd>
            </div>`)}
          </dl>` : nothing}
          <footer class="card-footer">${this.renderProductAction(product)}</footer>
        </article>`)}
    </div>`;
  }

  protected render() {
    const { title, centerTitle, layout, columns, attributes } = this.comparison;
    const visible = columns.flatMap(({ id, values }) => {
      const product = this.catalog.get(id)?.product;
      return product ? [{ id, product, values }] : [];
    });
    if (visible.length < 2) return nothing;
    const specs = attributes.filter(({ index }) => visible.some(column => column.values[index]));
    const accessibleTitle = title || comparisonTitle[this.language];
    const design = { ...this.config, section_button_color: this.config?.section_button_color || this.config?.section_link_color };
    return this.frame(html`<div class="comparison" data-layout=${layout}>
      ${title ? html`<h2 id="comparison-title" ?data-centered=${centerTitle}>${title}</h2>`
        : html`<span id="comparison-title" class="sr-only">${accessibleTitle}</span>`}
      ${layout === 'cards' ? this.renderCards(visible, specs) : this.renderTable(visible, specs, layout === 'classic')}
    </div>`, accessibleTitle, { design, fullWidth: true, palette: comparisonPalette(this, this.dark, design, layout) });
  }
}
