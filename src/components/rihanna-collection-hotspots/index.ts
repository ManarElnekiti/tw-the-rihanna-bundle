import { html, nothing, type PropertyValues } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { styleMap } from 'lit/directives/style-map.js';
import { contentSectionStyles } from '../../shared/content-section-styles';
import { RihannaSection } from '../../shared/section';
import { collectionImage, translated } from '../../shared/settings';
import { readCollectionPoints, type CollectionSettings } from './settings';
import { collectionHotspotStyles } from './styles';

const sectionLabel = { ar: 'اكتشف المجموعة', en: 'Explore the Collection' };
const sampleAlt = {
  ar: 'علبة عناية تحتوي على كريم ترطيب وسيروم ورد وأداة تدليك',
  en: 'A skincare gift box with moisturizer, rose serum and a facial roller',
};
const samplePhoto = new URL('./sample.webp', import.meta.url).href;

export default class CollectionHotspots extends RihannaSection<CollectionSettings> {
  static styles = [RihannaSection.styles, contentSectionStyles, collectionHotspotStyles];
  static properties = { ...RihannaSection.properties, activeIndex: { state: true } };
  declare private activeIndex: number;

  constructor() {
    super();
    this.activeIndex = 0;
  }

  protected willUpdate(changes: PropertyValues) {
    super.willUpdate(changes);
    if (changes.has('config') && changes.get('config')?.points !== this.config?.points) this.activeIndex = 0;
  }

  protected render() {
    const config = this.config;
    const lang = this.language;
    const points = readCollectionPoints(config?.points, lang);
    if (!points.length) return nothing;

    const title = translated(config?.title, lang);
    const description = translated(config?.description, lang);
    const upload = collectionImage(config?.image, lang, this.ownerDocument.baseURI);
    const photo = upload.src ? upload : { src: samplePhoto, alt: sampleAlt[lang] };

    return this.frame(html`<div class="collection">
      ${title || description ? html`<header>
        ${title ? html`<h2>${title}</h2>` : nothing}
        ${description ? html`<p>${description}</p>` : nothing}
      </header>` : nothing}
      <div class="layout">
        ${this.failedImages.has(photo.src) ? nothing : html`<figure class="photo"><div class="image-stage">
          ${keyed(photo.src, html`<img src=${photo.src} alt=${photo.alt} width="960" height="682"
            loading="lazy" decoding="async" @error=${this.handleImageError}>`)}
          ${points.map((point, i) => html`<button type="button" class="dot"
            style=${styleMap({ '--x': point.x + '%', '--y': point.y + '%' })}
            aria-label=${point.title} aria-pressed=${this.activeIndex === i} aria-controls=${'detail-' + i}
            @click=${() => { this.activeIndex = i; }}></button>`)}
        </div></figure>`}
        <ol class="points">
          ${points.map((point, i) => html`<li>
            <button type="button" class="row" aria-expanded=${this.activeIndex === i} aria-controls=${'detail-' + i}
              @click=${() => { this.activeIndex = this.activeIndex === i ? -1 : i; }}>
              <span>${point.title}</span><span class="indicator" aria-hidden="true"></span>
            </button>
            <p class="answer" id=${'detail-' + i} ?hidden=${this.activeIndex !== i}>${point.description}</p>
          </li>`)}
        </ol>
      </div>
    </div>`, title || sectionLabel[lang], { fullWidth: true });
  }
}
