import { html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { styleMap } from 'lit/directives/style-map.js';
import { contentSectionStyles } from '../../shared/content-section-styles';
import { BundleRail, renderRail } from '../../shared/rail';
import { sliderStyles } from '../../shared/rail-styles';
import { RihannaSection } from '../../shared/section';
import { enabled, translated } from '../../shared/settings';
import { readTestimonials, type TestimonialSettings } from './settings';
import { testimonialStyles } from './styles';

const labels = {
  ar: { group: 'قالوا عنا', prev: 'الرأي السابق', next: 'الرأي التالي' },
  en: { group: 'Testimonials', prev: 'Previous testimonial', next: 'Next testimonial' },
};

const personIcon = html`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"
  aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="3.5"></circle>
  <path d="M4.5 20a7.5 7.5 0 0 1 15 0" stroke-linecap="round"></path></svg>`;

export default class Testimonials extends RihannaSection<TestimonialSettings> {
  static styles = [RihannaSection.styles, contentSectionStyles, sliderStyles, testimonialStyles];
  private readonly rail = new BundleRail(this, () => enabled(this.config?.autoplay ?? false));

  protected render() {
    const config = this.config ?? {};
    const lang = this.language;
    const items = readTestimonials(config.testimonials, lang, this.ownerDocument.baseURI);
    if (!items.length) return nothing;

    const title = translated(config.title, lang);
    const description = translated(config.description, lang);
    const action = this.primaryLink;
    const words = labels[lang];
    const cards = items.map(({ name, quote, context, avatar }) => html`<li><figure class="card">
      <span class="quote-mark" aria-hidden="true">“</span>
      <blockquote><p>${quote}</p></blockquote>
      <figcaption>
        <span class="avatar" aria-hidden="true">${avatar && !this.failedImages.has(avatar)
          ? keyed(avatar, html`<img src=${avatar} alt="" width="48" height="48" loading="lazy" decoding="async"
              @error=${this.handleImageError}>`)
          : personIcon}</span>
        <div class="attribution"><strong>${name}</strong>${context ? html`<span>${context}</span>` : nothing}</div>
      </figcaption>
    </figure></li>`);

    return this.frame(html`<div class="testimonials" ?data-centered=${enabled(config.center_header ?? false)}
      ?data-glass-cards=${enabled(config.glass_cards ?? false)} style=${styleMap({ '--count': String(items.length) })}>
      ${title || description || action ? html`<header>
        ${title || description ? html`<div class="intro">
          ${title ? html`<h2>${title}</h2>` : nothing}${description ? html`<p>${description}</p>` : nothing}
        </div>` : nothing}
        ${action ? this.renderAction(action) : nothing}
      </header>` : nothing}
      ${cards.length === 1 ? html`<ul role="list">${cards}</ul>` : renderRail(this.rail, cards, 'testimonials-list', words)}
    </div>`, title || words.group, { fullWidth: true });
  }
}
