import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from 'lit/directives/style-map.js';
import { catalogDisplayStyles, renderCatalogPrice, reviewCount } from '../../shared/catalog-display';
import { loadCatalogProduct, type CatalogProduct } from '../../shared/catalog-product';
import { contentSectionStyles } from '../../shared/content-section-styles';
import { RihannaSection } from '../../shared/section';
import type { Language } from '../../shared/settings';
import { readComparison, type ComparisonSettings } from './settings';
import { comparisonStyles } from './styles';

const labels = {
  ar: { product: 'المنتج', price: 'السعر', regular: 'السعر قبل الخصم', rating: 'التقييم', missing: 'غير مذكور', view: 'عرض المنتج' },
  en: { product: 'Product', price: 'Price', regular: 'Original price', rating: 'Rating', missing: 'Not provided', view: 'View product' },
};

interface CatalogEntry {
  product?: CatalogProduct;
  failed?: boolean;
}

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

  private renderHeader(product: CatalogProduct) {
    return html`<th scope="col"><a class="product-link" href=${product.url} @focus=${this.revealFocusedProduct}>
      ${product.image && !this.failedImages.has(product.image)
        ? keyed(product.image, html`<img class="product-image" src=${product.image} alt="" width="240" height="240"
            loading="lazy" decoding="async" @error=${this.handleImageError}>`) : nothing}
      <span class="product-name">${product.name}</span>
    </a></th>`;
  }

  protected render() {
    const { title, columns, attributes } = this.comparison;
    const visible = columns.flatMap(({ id, values }) => {
      const product = this.catalog.get(id)?.product;
      return product ? [{ id, product, values }] : [];
    });
    if (visible.length < 2) return nothing;
    const lang = this.language, words = labels[lang];
    const row = (label: string, values: (string | TemplateResult | undefined)[]) => values.some(Boolean)
      ? html`<tr><th scope="row">${label}</th>${values.map(value => html`<td>${value || html`<span
          aria-hidden="true">—</span><span class="sr-only">${words.missing}</span>`}</td>`)}</tr>` : nothing;
    const prices = visible.map(({ product }) => product.price ? html`
      <bdi class="price">${renderCatalogPrice(product.price, lang)}</bdi>
      ${product.regularPrice ? html`<s class="regular"><span class="sr-only">${words.regular} </span>
        <bdi>${renderCatalogPrice(product.regularPrice, lang)}</bdi></s>` : nothing}` : undefined);
    const ratings = visible.map(({ product: { rating } }) => rating ? html`<span class="rating">
      <span aria-hidden="true">★</span>
      <bdi dir="ltr">${rating.value.toLocaleString(lang)} / ${(5).toLocaleString(lang)}</bdi>
      <span>(${reviewCount(rating.count, lang)})</span>
    </span>` : undefined);

    return this.frame(html`<div class="comparison">
      <h2 id="comparison-title">${title}</h2>
      <div class="table-scroll" role="region" aria-labelledby="comparison-title" tabindex="0">
        <table aria-labelledby="comparison-title" style=${styleMap({ '--product-count': String(visible.length) })}>
          <colgroup><col class="label-column"><col span=${visible.length}></colgroup>
          <thead><tr><th scope="col">${words.product}</th>
            ${repeat(visible, column => column.id, column => this.renderHeader(column.product))}
          </tr></thead>
          <tbody>
            ${row(words.price, prices)}
            ${row(words.rating, ratings)}
            ${attributes.map(({ label, index }) => row(label, visible.map(column => column.values[index])))}
          </tbody>
          <tfoot><tr>
            <th scope="row"><span class="sr-only">${words.view}</span></th>
            ${repeat(visible, column => column.id, ({ product }) => html`<td>
              <a class="action" href=${product.url} aria-label=${`${words.view} – ${product.name}`}
                @focus=${this.revealFocusedProduct}>${words.view}</a>
            </td>`)}
          </tr></tfoot>
        </table>
      </div>
    </div>`, title, { fullWidth: true, colorDefaults: { iconColor: '#8b4156' } });
  }
}
