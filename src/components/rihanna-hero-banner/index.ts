import { html, nothing, type PropertyValues } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { sliderChevron } from '../../shared/rail-styles';
import { RihannaSection } from '../../shared/section';
import { enabled, type Language } from '../../shared/settings';
import { HeroCarousel } from './carousel';
import { readSlides, type HeroSettings, type HeroSlide } from './settings';
import { heroStyles } from './styles';

const labels = {
  ar: { banner: 'بانر رئيسي', carousel: 'عرض شرائح', previous: 'الشريحة السابقة', next: 'الشريحة التالية',
    play: 'تشغيل العرض التلقائي', pause: 'إيقاف العرض التلقائي', position: (n: string, total: string) => `الشريحة ${n} من ${total}` },
  en: { banner: 'Hero banner', carousel: 'Carousel', previous: 'Previous slide', next: 'Next slide',
    play: 'Start automatic slide rotation', pause: 'Pause automatic slide rotation', position: (n: string, total: string) => `Slide ${n} of ${total}` },
};

export default class HeroBanner extends RihannaSection<HeroSettings> {
  static styles = [RihannaSection.styles, heroStyles];
  private readonly carousel = new HeroCarousel(this);
  private readonly failedImages = new Set<string>();
  private firstImageAboveFold?: boolean;

  protected willUpdate(changes: PropertyValues) {
    super.willUpdate(changes);
    if (changes.has('config')) this.failedImages.clear();
  }

  private available(url: string) {
    return this.failedImages.has(url) ? '' : url;
  }

  private imageFailed = (event: Event) => {
    const image = event.currentTarget as HTMLImageElement;
    this.failedImages.add(image.currentSrc || image.src);
    this.requestUpdate();
  };

  private renderMedia(slide: HeroSlide, first: boolean) {
    const mobile = this.available(slide.mobileImage);
    const src = this.available(slide.image) || mobile;
    if (!src) return nothing;
    this.firstImageAboveFold ??= this.getBoundingClientRect().top < this.ownerDocument.documentElement.clientHeight;
    const priority = first && this.firstImageAboveFold;
    return keyed(JSON.stringify([src, mobile]), html`<picture class="media">
      ${mobile && mobile !== src ? html`<source media="(max-width: 767px)" srcset=${mobile}>` : nothing}
      <img src=${src} alt=${slide.alt} width="1920" height="1080" decoding="async"
        loading=${first && !priority ? 'lazy' : 'eager'} fetchpriority=${priority ? 'high' : 'auto'} @error=${this.imageFailed}>
    </picture>`);
  }

  private renderControls(index: number, count: number, lang: Language, title: string) {
    const words = labels[lang];
    const number = (index + 1).toLocaleString(lang);
    const total = count.toLocaleString(lang);
    const position = words.position(number, total);
    const rotation = this.carousel;
    return html`<div class="controls">
      ${rotation.canRotate ? html`<button type="button" data-hero-rotation aria-controls="hero-slides"
        aria-label=${rotation.paused ? words.play : words.pause} @click=${rotation.toggleRotation}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
          <path d=${rotation.paused ? 'm8 5 11 7-11 7z' : 'M6 5h4v14H6zm8 0h4v14h-4z'} />
        </svg>
      </button>` : nothing}
      <button type="button" data-step="prev" aria-controls="hero-slides" aria-label=${words.previous}
        @click=${() => rotation.move(-1)}>${sliderChevron}</button>
      <span class="counter" dir="ltr" aria-hidden="true">${number} / ${total}</span>
      <button type="button" data-step="next" aria-controls="hero-slides" aria-label=${words.next}
        @click=${() => rotation.move(1)}>${sliderChevron}</button>
      <span class="sr-only" aria-live=${rotation.canRotate && !rotation.paused ? 'off' : 'polite'}
        aria-atomic="true">${title ? position + ' · ' + title : position}</span>
    </div>`;
  }

  private renderSlide(slide: HeroSlide, active: boolean, first: boolean) {
    // Inactive copy reserves the tallest slide's space. Its artwork loads on selection.
    const hasMedia = this.available(slide.image) || this.available(slide.mobileImage);
    return html`<div class="slide" ?data-hero-viewport=${active} ?inert=${!active}
      aria-hidden=${active ? nothing : 'true'}>
      ${active ? this.renderMedia(slide, first) : hasMedia ? html`<span class="media"></span>` : nothing}
      ${slide.title || slide.description || slide.action ? html`<div class="copy">
        ${slide.title ? html`<h2>${slide.title}</h2>` : nothing}
        ${slide.description ? html`<p>${slide.description}</p>` : nothing}
        ${slide.action ? this.renderAction(slide.action) : nothing}
      </div>` : nothing}
    </div>`;
  }

  protected render() {
    const lang = this.language;
    const slides = readSlides(this.config?.slides, lang, this.ownerDocument.baseURI).filter(slide =>
      slide.title || slide.description || slide.action || this.available(slide.image) || this.available(slide.mobileImage));
    const index = this.carousel.configure(slides.length, enabled(this.config?.autoplay ?? false));
    const slide = slides[index];
    if (!slide) return nothing;
    const multiple = slides.length > 1;
    const words = labels[lang];
    return this.frame(html`<div class="hero" ?data-hero-carousel=${multiple} tabindex=${multiple ? '0' : nothing}
      role=${multiple ? 'group' : nothing} aria-roledescription=${multiple ? words.carousel : nothing}
      aria-label=${multiple ? words.banner : nothing}>
      <div class="slides" id="hero-slides">
        ${slides.map((item, i) => this.renderSlide(item, i === index, i === 0))}
      </div>
      ${multiple ? this.renderControls(index, slides.length, lang, slide.title) : nothing}
    </div>`, multiple ? words.banner : slide.title || words.banner, { fullWidth: true });
  }
}
