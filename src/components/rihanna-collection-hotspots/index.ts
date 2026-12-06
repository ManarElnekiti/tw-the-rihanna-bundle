import { html, nothing, type PropertyValues } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { styleMap } from 'lit/directives/style-map.js';
import { contentSectionStyles } from '../../shared/content-section-styles';
import { RihannaSection } from '../../shared/section';
import { actionUrl, collectionImage, type Language } from '../../shared/settings';
import { positionImagePoints } from './image';
import { positionProductCard } from './position';
import { loadHotspotProduct, type HotspotProduct } from './product';
import { readCollectionGroup, readCollectionPoints, type CollectionSettings } from './settings';
import { collectionHotspotStyles } from './styles';

const copy = {
  ar: {
    section: 'اكتشف المجموعة', photo: 'علبة عناية تحتوي على كريم ترطيب وسيروم ورد وأداة تدليك',
    product: 'المنتج', view: 'عرض المنتج', close: 'إغلاق', loading: 'جارٍ تحميل المنتج…',
    unavailable: 'تفاصيل المنتج غير متاحة حاليًا.',
    outOfFive: 'من ٥ نجوم', save: 'وفر',
  },
  en: {
    section: 'Explore the Collection', photo: 'A skincare gift box with moisturizer, rose serum and a facial roller',
    product: 'Product', view: 'View product', close: 'Close', loading: 'Loading product…',
    unavailable: 'Product details are currently unavailable.',
    outOfFive: 'out of 5 stars', save: 'Save',
  },
};
const samplePhoto = new URL('./sample.webp', import.meta.url).href;

function reviewCount(count: number, lang: Language) {
  const number = count.toLocaleString(lang);
  if (lang === 'en') return number + (count === 1 ? ' review' : ' reviews');
  if (count === 1) return 'تقييم واحد';
  if (count === 2) return 'تقييمان';
  const plural = new Intl.PluralRules('ar').select(count);
  return number + (plural === 'few' ? ' تقييمات' : plural === 'many' ? ' تقييمًا' : ' تقييم');
}

function savingsLabel(percent: number, lang: Language) {
  const format = (value: number) => (value / 100).toLocaleString(lang, { style: 'percent' });
  if (percent < 1) return '<' + format(1);
  if (percent > 99 && percent < 100) return '>' + format(99);
  return format(percent);
}

interface Selection {
  index: number;
  language: Language;
  product?: HotspotProduct;
  loading: boolean;
}

interface GroupRequest {
  id: number;
  language: Language;
  product?: HotspotProduct;
}

export default class CollectionHotspots extends RihannaSection<CollectionSettings> {
  static styles = [RihannaSection.styles, contentSectionStyles, collectionHotspotStyles];
  static properties = { ...RihannaSection.properties, selection: { state: true } };
  declare private selection?: Selection;
  private resize?: ResizeObserver;
  private group?: ReturnType<typeof readCollectionGroup>;
  private groupRequest?: GroupRequest;

  protected willUpdate(changes: PropertyValues) {
    super.willUpdate(changes);
    this.group = readCollectionGroup(this.config, this.language, this.ownerDocument.baseURI);
    if (this.groupRequest?.id !== this.group?.productId || this.groupRequest?.language !== this.language) {
      this.groupRequest = undefined;
    }
    if (this.selection && (this.selection.language !== this.language ||
      (changes.has('config') && changes.get('config')?.points !== this.config?.points))) this.selection = undefined;
  }

  private positionPhoto = () => {
    const stage = this.renderRoot.querySelector<HTMLElement>('.image-stage');
    if (!stage) return;
    positionImagePoints(stage);
    if (stage.parentElement) positionProductCard(stage.parentElement);
  };

  protected updated() {
    super.updated();
    const id = this.group?.productId;
    if (id && !this.groupRequest && this.isConnected) {
      const request: GroupRequest = { id, language: this.language };
      this.groupRequest = request;
      void loadHotspotProduct(id, request.language, this.ownerDocument.baseURI).then(product => {
        if (this.groupRequest === request && product) {
          request.product = product;
          this.requestUpdate();
        }
      });
    }
    this.resize?.disconnect();
    this.positionPhoto();
    const card = this.renderRoot.querySelector<HTMLElement>('.product-card');
    const stage = this.renderRoot.querySelector<HTMLElement>('.image-stage');
    if (stage) {
      this.resize ??= new ResizeObserver(this.positionPhoto);
      this.resize.observe(stage);
      if (card) this.resize.observe(card);
    }
  }

  disconnectedCallback() {
    this.resize?.disconnect();
    this.groupRequest = undefined;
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

  private renderGroup(lang: Language) {
    const group = this.group;
    if (!group) return nothing;
    const product = this.groupRequest?.product;
    const title = product?.name || group.title;
    if (!title && !group.label) return nothing;
    const rating = product?.rating;
    const words = copy[lang];
    return html`<div class="collection-info">
      ${title ? html`<h2 class="collection-title">${title}</h2>` : nothing}
      ${rating ? html`<div class="collection-rating">
        <span class="stars" role="img" aria-label=${rating.value.toLocaleString(lang) + ' ' + words.outOfFive}
          style=${styleMap({ '--rating-fill': rating.value * 20 + '%' })}>★★★★★<span class="stars-fill" aria-hidden="true">★★★★★</span></span>
        <span class="review-count">(${reviewCount(rating.count, lang)})</span>
      </div>` : nothing}
      ${product?.price ? html`<div class="collection-prices">
        <bdi class="current-price">${product.price}</bdi>
        ${product.regularPrice ? html`<del class="original-price"><bdi>${product.regularPrice}</bdi></del>` : nothing}
        ${product.discountPercent ? html`<span class="discount">${words.save}
          <bdi>${savingsLabel(product.discountPercent, lang)}</bdi></span>` : nothing}
      </div>` : nothing}
      ${group.label ? html`<div class="group-action">${this.renderAction(group)}</div>` : nothing}
    </div>`;
  }

  protected render() {
    const config = this.config;
    if (!config) return nothing;
    const lang = this.language, words = copy[lang], base = this.ownerDocument.baseURI;
    const points = readCollectionPoints(config.points, lang);
    const upload = collectionImage(config.image, lang, base);
    const photo = upload.src ? upload : { src: samplePhoto, alt: words.photo };
    const failed = this.failedImages.has(photo.src);
    const group = this.renderGroup(lang);
    if (failed && !points.length && group === nothing) return nothing;

    const selected = this.selection;
    const point = selected && points[selected.index];
    const details = selected?.product;
    const productLabel = (index: number) => points[index].title || words.product + ' ' + (index + 1).toLocaleString(lang);
    const href = details?.url || (point?.productId && !selected?.loading ? actionUrl('redirect/products/' + point.productId, base) : '');

    return this.frame(html`<div class="collection">
      ${!failed || points.length ? html`<figure class="photo" ?data-failed=${failed}
        @keydown=${(event: KeyboardEvent) => {
          if (this.selection && event.key === 'Escape') { event.stopPropagation(); this.closeCard(); }
        }}>
        <div class="image-stage">
          ${failed ? nothing : keyed(photo.src, html`<img src=${photo.src} alt=${photo.alt} width="960" height="682"
            loading="lazy" decoding="async" @load=${this.positionPhoto} @error=${this.handleImageError}>`)}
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
      ${group}
    </div>`, this.groupRequest?.product?.name || this.group?.title || words.section, { fullWidth: true });
  }
}
