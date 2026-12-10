import { html, nothing, type PropertyValues } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { styleMap } from 'lit/directives/style-map.js';
import { catalogDisplayStyles, renderCatalogPrice, reviewCount } from '../../shared/catalog-display';
import { contentSectionStyles } from '../../shared/content-section-styles';
import { RihannaSection } from '../../shared/section';
import { collectionImage, type Language } from '../../shared/settings';
import { positionImagePoints } from './image';
import { positionProductCard } from './position';
import { loadCatalogProduct, type CatalogProduct } from '../../shared/catalog-product';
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

function savingsLabel(percent: number, lang: Language) {
  const format = (value: number) => (value / 100).toLocaleString(lang, { style: 'percent' });
  if (percent < 1) return '<' + format(1);
  if (percent > 99 && percent < 100) return '>' + format(99);
  return format(percent);
}

interface Selection {
  index: number;
  language: Language;
  openedBy: 'hover' | 'press' | 'keyboard';
  product?: CatalogProduct;
  loading: boolean;
}

interface GroupRequest {
  id: number;
  language: Language;
  // Undefined while loading, null if the lookup failed.
  product?: CatalogProduct | null;
}

export default class CollectionHotspots extends RihannaSection<CollectionSettings> {
  static styles = [RihannaSection.styles, contentSectionStyles, catalogDisplayStyles, collectionHotspotStyles];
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
    if (this.groupRequest?.id !== this.group?.productId || this.groupRequest?.language !== this.language ||
        (this.groupRequest?.product === null && changes.has('config'))) {
      this.groupRequest = undefined;
    }
    const previous = changes.get('config');
    if (this.selection && (this.selection.language !== this.language || (changes.has('config') &&
      (previous?.points !== this.config?.points || previous?.image !== this.config?.image)))) this.selection = undefined;
  }

  private positionPhoto = () => {
    if (!this.stage) return;
    const buttons = this.stage.querySelectorAll<HTMLElement>('.dot');
    positionImagePoints(this.stage, buttons);
    if (this.card) positionProductCard(this.stage, this.card, buttons);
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
      void loadCatalogProduct(id, request.language, this.ownerDocument.baseURI).then(product => {
        if (this.groupRequest !== request) return;
        request.product = product ?? null;
        if (product) this.requestUpdate();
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
        void loadCatalogProduct(id, selection.language, this.ownerDocument.baseURI).then(product => {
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
        <bdi class="current-price">${renderCatalogPrice(product.price, lang)}</bdi>
        ${discount ? html`<div class="price-comparison">
          ${product.regularPrice ? html`<del class="original-price"><bdi>${renderCatalogPrice(product.regularPrice, lang)}</bdi></del>` : nothing}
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
    const details = selected?.product;
    const productLabel = (index: number) => {
      if (selected?.index === index && details) return details.name;
      return points[index].title || words.product + ' ' + (index + 1).toLocaleString(lang);
    };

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
            aria-label=${productLabel(i)}
            aria-haspopup="dialog" aria-expanded=${selected?.index === i} aria-controls=${selected?.index === i ? 'product-card' : nothing}
            @pointerenter=${(event: PointerEvent) => {
              if (event.pointerType === 'mouse') void this.selectPoint(i, item.productId, 'hover');
            }}
            @click=${(event: MouseEvent) => this.selectPoint(i, item.productId, event.detail === 0 ? 'keyboard' : 'press')}>
            <span class="pulse" aria-hidden="true"></span>
          </button>`)}
        </div>
        ${selected && points[selected.index] ? html`<div class="product-card" id="product-card" role="dialog" aria-labelledby="product-name">
          <div class="card-content" aria-live="polite" aria-atomic="true" aria-busy=${selected.loading}>
            <h3 class="product-name" id="product-name">${productLabel(selected.index)}</h3>
            ${details?.price ? html`<p class="price"><bdi>${details.price}</bdi></p>` : nothing}
            ${details
              ? html`<a class="product-link" href=${details.url}>${words.view}<span aria-hidden="true">${lang === 'ar' ? '←' : '→'}</span></a>`
              : html`<p>${selected.loading ? words.loading : words.unavailable}</p>`}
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
