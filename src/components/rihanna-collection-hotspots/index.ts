import { html, nothing, type PropertyValues } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { styleMap } from 'lit/directives/style-map.js';
import { contentSectionStyles } from '../../shared/content-section-styles';
import { RihannaSection } from '../../shared/section';
import { actionUrl, collectionImage, type Language } from '../../shared/settings';
import { positionImagePoints } from './image';
import { positionProductCard } from './position';
import { loadHotspotProduct, splitRiyalPrice, type HotspotProduct } from './product';
import { readCollectionGroup, readCollectionPoints, type CollectionSettings } from './settings';
import { collectionHotspotStyles } from './styles';

const copy = {
  ar: {
    section: 'اكتشف المجموعة',
    product: 'المنتج', view: 'عرض المنتج', close: 'إغلاق', loading: 'جارٍ تحميل المنتج…',
    unavailable: 'تفاصيل المنتج غير متاحة حاليًا.',
    outOfFive: 'من ٥ نجوم', save: 'وفر',
  },
  en: {
    section: 'Explore the Collection',
    product: 'Product', view: 'View product', close: 'Close', loading: 'Loading product…',
    unavailable: 'Product details are currently unavailable.',
    outOfFive: 'out of 5 stars', save: 'Save',
  },
};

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

function collectionPrice(text: string, lang: Language) {
  const riyal = splitRiyalPrice(text);
  if (!riyal) return text;
  // Official Saudi Central Bank symbol, independent of the host theme's icon font.
  // https://www.sama.gov.sa/ar-sa/Currency/Documents/Saudi_Riyal_Symbol-2.svg
  return html`${riyal.prefix}<bdi class="sar-amount" dir="ltr"><svg class="sar-symbol" role="img"
    aria-label=${lang === 'ar' ? 'ريال سعودي' : 'Saudi riyal'} viewBox="0 0 1124.14 1256.39"
    width=".76em" height=".85em" fill="currentColor">
    <path d="M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z"/>
    <path d="M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z"/>
  </svg> <span class="amount-number">${riyal.number}</span></bdi>`;
}

interface Selection {
  index: number;
  language: Language;
  openedBy: 'hover' | 'press' | 'keyboard';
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
  private stage: HTMLElement | null = null;
  private card: HTMLElement | null = null;
  private group?: ReturnType<typeof readCollectionGroup>;
  private groupRequest?: GroupRequest;

  protected willUpdate(changes: PropertyValues) {
    super.willUpdate(changes);
    this.group = readCollectionGroup(this.config, this.language, this.ownerDocument.baseURI);
    if (this.groupRequest?.id !== this.group?.productId || this.groupRequest?.language !== this.language) {
      this.groupRequest = undefined;
    }
    const previous = changes.get('config');
    if (this.selection && (this.selection.language !== this.language || (changes.has('config') &&
      (previous?.points !== this.config?.points || previous?.image !== this.config?.image)))) this.selection = undefined;
  }

  private positionPhoto = () => {
    if (!this.stage) return;
    positionImagePoints(this.stage);
    if (this.card) positionProductCard(this.stage, this.card);
  };

  protected updated() {
    super.updated();
    const stage = this.renderRoot.querySelector<HTMLElement>('.image-stage');
    const card = this.renderRoot.querySelector<HTMLElement>('.product-card');
    if (stage !== this.stage || card !== this.card) {
      this.resize?.disconnect();
      this.stage = stage;
      this.card = card;
      if (stage) {
        this.resize ??= new ResizeObserver(this.positionPhoto);
        this.resize.observe(stage);
        if (card) this.resize.observe(card);
      }
    }
    this.positionPhoto();
    const id = this.group?.productId;
    if (stage && id && !this.groupRequest && this.isConnected) {
      const request: GroupRequest = { id, language: this.language };
      this.groupRequest = request;
      void loadHotspotProduct(id, request.language, this.ownerDocument.baseURI).then(product => {
        if (this.groupRequest === request && product) {
          request.product = product;
          this.requestUpdate();
        }
      });
    }
  }

  connectedCallback() {
    super.connectedCallback();
    this.ownerDocument.addEventListener('keydown', this.dismissHoveredOnEscape);
  }

  disconnectedCallback() {
    this.ownerDocument.removeEventListener('keydown', this.dismissHoveredOnEscape);
    this.resize?.disconnect();
    this.stage = null;
    this.card = null;
    this.groupRequest = undefined;
    this.selection = undefined;
    super.disconnectedCallback();
  }

  private closeCard(restoreFocus = true) {
    const trigger = restoreFocus && this.renderRoot.querySelector<HTMLButtonElement>('.dot[aria-expanded="true"]');
    this.selection = undefined;
    if (trigger) trigger.focus({ preventScroll: true });
  }

  private dismissHoveredOnEscape = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !event.defaultPrevented && this.selection?.openedBy === 'hover') this.closeCard(false);
  };

  private leavePhoto() {
    if (this.selection?.openedBy === 'hover' && !this.renderRoot.querySelector('.product-card:focus-within')) {
      this.closeCard(false);
    }
  }

  private async selectPoint(index: number, id: number | undefined, openedBy: Selection['openedBy']) {
    if (this.selection?.index === index) {
      if (openedBy === 'hover') return;
      if (this.selection.openedBy !== 'hover') {
        this.closeCard();
        return;
      }
      // Clicking a hover preview pins it while keeping its pending catalogue request.
      this.selection.openedBy = openedBy;
    } else {
      const selection: Selection = { index, openedBy, language: this.language, loading: id !== undefined };
      this.selection = selection;
      if (id !== undefined) {
        void loadHotspotProduct(id, selection.language, this.ownerDocument.baseURI).then(product => {
          if (this.selection === selection) this.selection = { ...selection, product, loading: false };
        });
      }
    }
    if (openedBy === 'keyboard') {
      await this.updateComplete;
      if (this.selection?.index === index) this.renderRoot.querySelector<HTMLButtonElement>('.close')?.focus({ preventScroll: true });
    }
  }

  private renderGroup(lang: Language, title: string | undefined) {
    const group = this.group;
    if (!group) return nothing;
    const product = this.groupRequest?.product;
    if (!title && !group.label) return nothing;
    const rating = product?.rating;
    const discount = product?.discountPercent;
    const words = copy[lang];
    return html`<div class="collection-info">
      ${title ? html`<h2 class="collection-title">${title}</h2>` : nothing}
      ${rating ? html`<div class="collection-rating">
        <span class="stars" role="img" aria-label=${rating.value.toLocaleString(lang) + ' ' + words.outOfFive}
          style=${styleMap({ '--rating-fill': rating.value * 20 + '%' })}>★★★★★<span class="stars-fill" aria-hidden="true">★★★★★</span></span>
        <span class="review-count">(${reviewCount(rating.count, lang)})</span>
      </div>` : nothing}
      ${product?.price ? html`<div class="collection-prices">
        <bdi class="current-price">${collectionPrice(product.price, lang)}</bdi>
        ${discount ? html`<div class="price-comparison">
          ${product.regularPrice ? html`<del class="original-price"><bdi>${collectionPrice(product.regularPrice, lang)}</bdi></del>` : nothing}
          <span class="discount">${words.save} <bdi>${savingsLabel(discount, lang)}</bdi></span>
        </div>` : nothing}
      </div>` : nothing}
      ${group.label ? html`<div class="group-action">${this.renderAction(group)}</div>` : nothing}
    </div>`;
  }

  protected render() {
    const config = this.config;
    if (!config) return nothing;
    const lang = this.language, words = copy[lang], base = this.ownerDocument.baseURI;
    const photo = collectionImage(config.image, lang, base);
    if (!photo.src || this.failedImages.has(photo.src)) return nothing;
    const points = readCollectionPoints(config.points, lang);
    const groupTitle = this.groupRequest?.product?.name || this.group?.title;

    const selected = this.selection;
    const point = selected && points[selected.index];
    const details = selected?.product;
    const productLabel = (index: number) => points[index].title || words.product + ' ' + (index + 1).toLocaleString(lang);
    const href = details?.url || (point?.productId && !selected?.loading ? actionUrl('redirect/products/' + point.productId, base) : '');

    return this.frame(html`<div class="collection">
      <figure class="photo" @pointerleave=${this.leavePhoto} @keydown=${(event: KeyboardEvent) => {
        if (event.key === 'Escape' && this.selection) {
          event.stopPropagation();
          this.closeCard();
        }
      }}>
        <div class="image-stage">
          ${keyed(photo.src, html`<img src=${photo.src} alt=${photo.alt} width="960" height="540"
            loading="lazy" decoding="async" @load=${this.positionPhoto} @error=${this.handleImageError}>`)}
          ${points.map((item, i) => html`<button type="button" class="dot"
            style=${styleMap({ '--x': item.x + '%', '--y': item.y + '%' })}
            aria-label=${selected?.index === i && details ? details.name : productLabel(i)}
            aria-haspopup="dialog" aria-expanded=${selected?.index === i} aria-controls=${selected?.index === i ? 'product-card' : nothing}
            @pointerenter=${(event: PointerEvent) => {
              if (event.pointerType === 'mouse') void this.selectPoint(i, item.productId, 'hover');
            }}
            @click=${(event: MouseEvent) => this.selectPoint(i, item.productId, event.detail === 0 ? 'keyboard' : 'press')}>
            <span class="pulse" aria-hidden="true"></span>
          </button>`)}
        </div>
        ${selected && point ? html`<div class="product-card" id="product-card" role="dialog" aria-labelledby="product-name">
          <div class="card-content" aria-live="polite" aria-atomic="true" aria-busy=${selected.loading}>
            <h3 class="product-name" id="product-name">${details?.name || productLabel(selected.index)}</h3>
            ${details?.price ? html`<p class="price"><bdi>${details.price}</bdi></p>` : nothing}
            ${details ? nothing : html`<p>${selected.loading ? words.loading : words.unavailable}</p>`}
            ${href ? html`<a class="product-link" href=${href}>${words.view}<span aria-hidden="true">${lang === 'ar' ? '←' : '→'}</span></a>` : nothing}
          </div>
          <button type="button" class="close" aria-label=${words.close} @click=${() => this.closeCard()}>×</button>
        </div>` : nothing}
      </figure>
      ${this.renderGroup(lang, groupTitle)}
    </div>`, groupTitle || words.section, {
      fullWidth: true,
      // Saved templates may still include the former accent override.
      design: { ...config, section_icon_color: undefined },
      colorDefaults: { lightBackground: '#ffffff', iconColor: '#8b4156' },
    });
  }
}
