import { html, nothing, type PropertyValues } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { styleMap } from 'lit/directives/style-map.js';
import { contentSectionStyles } from '../../shared/content-section-styles';
import { RihannaSection } from '../../shared/section';
import { actionUrl, collectionImage, translated, type Language } from '../../shared/settings';
import { positionProductCard } from './position';
import { loadHotspotProduct, type HotspotProduct } from './product';
import { readCollectionAction, readCollectionPoints, type CollectionSettings } from './settings';
import { collectionHotspotStyles } from './styles';

const copy = {
  ar: {
    section: 'اكتشف المجموعة', photo: 'علبة عناية تحتوي على كريم ترطيب وسيروم ورد وأداة تدليك',
    product: 'المنتج', view: 'عرض المنتج', close: 'إغلاق', loading: 'جارٍ تحميل المنتج…',
    unavailable: 'تفاصيل المنتج غير متاحة حاليًا.',
  },
  en: {
    section: 'Explore the Collection', photo: 'A skincare gift box with moisturizer, rose serum and a facial roller',
    product: 'Product', view: 'View product', close: 'Close', loading: 'Loading product…',
    unavailable: 'Product details are currently unavailable.',
  },
};
const samplePhoto = new URL('./sample.webp', import.meta.url).href;

interface Selection {
  index: number;
  language: Language;
  product?: HotspotProduct;
  loading: boolean;
}

export default class CollectionHotspots extends RihannaSection<CollectionSettings> {
  static styles = [RihannaSection.styles, contentSectionStyles, collectionHotspotStyles];
  static properties = { ...RihannaSection.properties, selection: { state: true } };
  declare private selection?: Selection;
  private resize?: ResizeObserver;

  protected willUpdate(changes: PropertyValues) {
    super.willUpdate(changes);
    if (this.selection && (this.selection.language !== this.language ||
      (changes.has('config') && changes.get('config')?.points !== this.config?.points))) this.selection = undefined;
  }

  private positionCard = () => {
    const figure = this.renderRoot.querySelector<HTMLElement>('.photo');
    if (figure) positionProductCard(figure);
  };

  protected updated() {
    super.updated();
    this.resize?.disconnect();
    this.positionCard();
    const card = this.renderRoot.querySelector<HTMLElement>('.product-card');
    const stage = this.renderRoot.querySelector<HTMLElement>('.image-stage');
    if (card && stage) {
      this.resize ??= new ResizeObserver(this.positionCard);
      this.resize.observe(stage);
      this.resize.observe(card);
    }
  }

  disconnectedCallback() {
    this.resize?.disconnect();
    this.selection = undefined;
    super.disconnectedCallback();
  }

  private closeCard() {
    const trigger = this.renderRoot.querySelector<HTMLButtonElement>('.photo button[aria-expanded="true"]');
    this.selection = undefined;
    trigger?.focus({ preventScroll: true });
  }

  private async selectPoint(index: number, id: number | undefined, keyboard: boolean) {
    if (this.selection?.index === index) {
      this.closeCard();
      return;
    }
    const selection: Selection = { index, language: this.language, loading: id !== undefined };
    this.selection = selection;
    if (keyboard) {
      await this.updateComplete;
      if (this.selection === selection) this.renderRoot.querySelector<HTMLButtonElement>('.close')?.focus({ preventScroll: true });
    }
    if (id !== undefined && this.selection === selection) {
      const product = await loadHotspotProduct(id, selection.language, this.ownerDocument.baseURI);
      // A later selection or dismissal takes precedence over a slower catalogue response.
      if (this.selection === selection) this.selection = { ...selection, product, loading: false };
    }
  }

  protected render() {
    const config = this.config;
    if (!config) return nothing;
    const lang = this.language, words = copy[lang], base = this.ownerDocument.baseURI;
    const points = readCollectionPoints(config.points, lang);
    const title = translated(config.title, lang), description = translated(config.description, lang);
    const upload = collectionImage(config.image, lang, base);
    const photo = upload.src ? upload : { src: samplePhoto, alt: words.photo };
    const failed = this.failedImages.has(photo.src);
    const group = readCollectionAction(config, lang, base);
    if (failed && !points.length && !group) return nothing;

    const selected = this.selection;
    const point = selected && points[selected.index];
    const details = selected?.product;
    const productLabel = (index: number) => points[index].title || words.product + ' ' + (index + 1).toLocaleString(lang);
    const href = details?.url || (point?.productId && !selected?.loading ? actionUrl('redirect/products/' + point.productId, base) : '');

    return this.frame(html`<div class="collection">
      ${title || (description && points.length) ? html`<header>
        ${title ? html`<h2>${title}</h2>` : nothing}
        ${description && points.length ? html`<p>${description}</p>` : nothing}
      </header>` : nothing}
      ${!failed || points.length ? html`<figure class="photo" ?data-failed=${failed}
        @keydown=${(event: KeyboardEvent) => {
          if (this.selection && event.key === 'Escape') { event.stopPropagation(); this.closeCard(); }
        }}>
        <div class="image-stage">
          ${failed ? nothing : keyed(photo.src, html`<img src=${photo.src} alt=${photo.alt} width="960" height="682"
            loading="lazy" decoding="async" @error=${this.handleImageError}>`)}
          ${points.map((item, i) => html`<button type="button" class=${failed ? 'fallback-point' : 'dot'}
            style=${styleMap({ '--x': item.x + '%', '--y': item.y + '%' })}
            aria-label=${selected?.index === i && details ? details.name : productLabel(i)}
            aria-haspopup="dialog" aria-expanded=${selected?.index === i} aria-controls=${selected?.index === i ? 'product-card' : nothing}
            @click=${(event: MouseEvent) => this.selectPoint(i, item.productId, event.detail === 0)}>
            ${failed ? productLabel(i) : html`<span class="pulse" aria-hidden="true"></span>`}
          </button>`)}
        </div>
        ${selected && point ? html`<div class="product-card" id="product-card" role="dialog" aria-labelledby="product-name">
          <div class="card-content" aria-live="polite" aria-atomic="true">
            <h3 class="product-name" id="product-name">${details?.name || productLabel(selected.index)}</h3>
            ${details?.price ? html`<p class="price"><bdi>${details.price}</bdi></p>` : nothing}
            ${details ? nothing : html`<p class="status">${selected.loading ? words.loading : words.unavailable}</p>`}
            ${href ? html`<a class="product-link" href=${href}>${words.view}<span aria-hidden="true">${lang === 'ar' ? '←' : '→'}</span></a>` : nothing}
          </div>
          <button type="button" class="close" aria-label=${words.close} @click=${this.closeCard}>×</button>
        </div>` : nothing}
      </figure>` : nothing}
      ${group ? html`<div class="group-action">${this.renderAction(group)}</div>` : nothing}
    </div>`, title || words.section, { fullWidth: true });
  }
}
