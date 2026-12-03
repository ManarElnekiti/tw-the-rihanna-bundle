import { html, nothing, type PropertyValues } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { styleMap } from 'lit/directives/style-map.js';
import { renderSliderArrows, sliderArrowStyles } from '../../shared/rail-styles';
import { RihannaSection } from '../../shared/section';
import { enabled, selected, type Language } from '../../shared/settings';
import { HeroCarousel } from './carousel';
import { heroLayout, readSlides, type HeroSettings, type HeroSlide } from './settings';
import { heroStyles } from './styles';

const mobileArtQuery = '(max-width: 767px)';

const labels = {
  ar: { banner: 'بانر رئيسي', carousel: 'عرض شرائح', previous: 'الشريحة السابقة', next: 'الشريحة التالية',
    position: (n: string, total: string) => `الشريحة ${n} من ${total}` },
  en: { banner: 'Hero banner', carousel: 'Carousel', previous: 'Previous slide', next: 'Next slide',
    position: (n: string, total: string) => `Slide ${n} of ${total}` },
};

// The photograph is the backdrop in overlay mode, so keep the merchant's chosen ink.
function imageInk(color?: string | null) {
  return color && CSS.supports('color', color) ? color : undefined;
}

export default class HeroBanner extends RihannaSection<HeroSettings> {
  static styles = [RihannaSection.styles, sliderArrowStyles, heroStyles];
  private readonly carousel = new HeroCarousel(this);
  private readonly failedImages = new Set<string>();
  private firstImageAboveFold?: boolean;
  private mobileArt?: MediaQueryList;
  private readonly updateImageAlt = () => this.requestUpdate();

  connectedCallback() {
    super.connectedCallback();
    this.mobileArt = this.ownerDocument.defaultView?.matchMedia(mobileArtQuery);
    this.mobileArt?.addEventListener('change', this.updateImageAlt);
  }

  disconnectedCallback() {
    this.mobileArt?.removeEventListener('change', this.updateImageAlt);
    super.disconnectedCallback();
  }

  protected willUpdate(changes: PropertyValues) {
    super.willUpdate(changes);
    if (changes.has('config')) this.failedImages.clear();
  }

  private imageFailed = async (event: Event) => {
    const image = event.currentTarget as HTMLImageElement;
    const focused = this.shadowRoot?.activeElement;
    this.failedImages.add(image.currentSrc || image.src);
    this.requestUpdate();
    if (focused?.matches('button')) {
      await this.updateComplete;
      if (!focused.isConnected && this.ownerDocument.activeElement === this.ownerDocument.body) {
        // A failed image-only slide can remove the navigation button that had focus.
        const section = this.renderRoot.querySelector('section');
        if (section?.isConnected) {
          section.tabIndex = -1;
          section.focus({ preventScroll: true });
        }
      }
    }
  };

  private renderMedia({ image, mobileImage, alt, mobileAlt }: HeroSlide, first: boolean) {
    if (this.firstImageAboveFold === undefined) {
      const bounds = this.getBoundingClientRect();
      this.firstImageAboveFold = bounds.bottom >= 0 && bounds.top < this.ownerDocument.documentElement.clientHeight;
    }
    const priority = first && this.firstImageAboveFold;
    return keyed(JSON.stringify([image, mobileImage]), html`<picture class="media">
      ${mobileImage && mobileImage !== image ? html`<source media=${mobileArtQuery} srcset=${mobileImage}>` : nothing}
      <img src=${image} alt=${mobileImage && this.mobileArt?.matches ? mobileAlt : alt} width="1920" height="1080" decoding="async"
        loading=${first && !priority ? 'lazy' : 'eager'} fetchpriority=${priority ? 'high' : 'auto'} @error=${this.imageFailed}>
    </picture>`);
  }

  private renderNavigation(index: number, slides: HeroSlide[], lang: Language) {
    const words = labels[lang];
    const total = slides.length.toLocaleString(lang);
    const description = (i: number) => {
      const position = words.position((i + 1).toLocaleString(lang), total);
      return slides[i].title ? position + ' · ' + slides[i].title : position;
    };
    return html`
      ${renderSliderArrows('hero-slides', {
        previous: { label: words.previous, available: index > 0 },
        next: { label: words.next, available: index < slides.length - 1 },
        move: step => this.carousel.move(step),
        focusableEnds: true,
      })}
      <div class="pagination">
        ${slides.map((_, i) => html`<button type="button" class="page-dot" aria-label=${description(i)}
          aria-current=${i === index ? 'true' : nothing} aria-controls="hero-slides"
          @click=${() => this.carousel.goTo(i)}></button>`)}
      </div>
      <span class="sr-only" aria-live=${this.carousel.allowsAutoplay ? 'off' : 'polite'}
        aria-atomic="true">${description(index)}</span>`;
  }

  private renderSlide(slide: HeroSlide, active: boolean, first: boolean) {
    // Inactive copy reserves the tallest slide's space. Its artwork loads on selection.
    return html`<div class="slide" data-focus=${slide.focus} ?data-hero-viewport=${active} ?inert=${!active}
      aria-hidden=${active ? nothing : 'true'}>
      ${slide.image ? (active ? this.renderMedia(slide, first) : html`<span class="media"></span>`) : nothing}
      ${slide.title || slide.description || slide.action ? html`<div class="copy">
        ${slide.title ? html`<h2>${slide.title}</h2>` : nothing}
        ${slide.description ? html`<p>${slide.description}</p>` : nothing}
        ${slide.action ? this.renderAction(slide.action) : nothing}
      </div>` : nothing}
    </div>`;
  }

  protected render() {
    const lang = this.language;
    const slides = readSlides(this.config?.slides, lang, this.ownerDocument.baseURI, this.failedImages);
    const index = this.carousel.configure(slides.length, enabled(this.config?.autoplay ?? false));
    const slide = slides[index];
    if (!slide) return nothing;
    const multiple = slides.length > 1;
    const words = labels[lang];
    const { width, content, shade } = heroLayout(this.config);
    const custom = content === 'overlay' && selected(this.config?.section_color_mode) === 'custom' ? this.config : undefined;
    return this.frame(html`<div class="hero rb-slider-frame" data-width=${width} data-layout=${content} data-shade=${shade}
      style=${styleMap({
        '--hero-image-heading': imageInk(custom?.section_heading_color),
        '--hero-image-copy': imageInk(custom?.section_text_color),
      })}
      ?data-hero-carousel=${multiple} tabindex=${multiple ? '0' : nothing}
      role=${multiple ? 'group' : nothing} aria-roledescription=${multiple ? words.carousel : nothing}
      aria-label=${multiple ? words.banner : nothing}>
      <div class="slides" id="hero-slides">
        ${slides.map((item, i) => this.renderSlide(item, i === index, i === 0))}
      </div>
      ${multiple ? this.renderNavigation(index, slides, lang) : nothing}
    </div>`, multiple ? words.banner : slide.title || words.banner, { fullWidth: true });
  }
}
