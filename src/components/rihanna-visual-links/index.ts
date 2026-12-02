import { html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { styleMap } from 'lit/directives/style-map.js';
import { BundleRail, renderRail } from '../../shared/rail';
import { sliderChevron, sliderStyles } from '../../shared/rail-styles';
import { contentSectionStyles } from '../../shared/content-section-styles';
import { RihannaSection } from '../../shared/section';
import { enabled, selected, translated } from '../../shared/settings';
import { cardLayout, readCards, type CardSettings } from './settings';
import { visualLinkStyles } from './styles';

const labels = {
  ar: { group: 'بطاقات مميزة', open: 'فتح البطاقة', prev: 'البطاقة السابقة', next: 'البطاقة التالية',
    pause: 'إيقاف التمرير التلقائي', play: 'تشغيل التمرير التلقائي' },
  en: { group: 'Featured cards', open: 'Open card', prev: 'Previous card', next: 'Next card',
    pause: 'Pause autoplay', play: 'Play autoplay' },
};

function cardItem(card: ReturnType<typeof readCards>[number], fallback: string) {
  const hasCopy = !!(card.title || card.description || card.cta);
  const content = html`
    ${card.image ? html`<span class="media">${keyed(card.image, html`
      <img src=${card.image} alt=${hasCopy ? '' : card.alt} width="900" height="900" loading="lazy" decoding="async"
        @error=${(event: Event) => { (event.currentTarget as HTMLImageElement).hidden = true; }}>
      <span class="missing-image" aria-hidden="true">${hasCopy ? '' : card.alt || fallback}</span>
    `)}</span>` : nothing}
    ${hasCopy ? html`<div class="copy">
      ${card.title ? html`<h3>${card.title}</h3>` : nothing}
      ${card.description ? html`<p>${card.description}</p>` : nothing}
      ${card.cta ? html`<span class="cta">${card.cta}${sliderChevron}</span>` : nothing}
    </div>` : nothing}`;
  return html`<li>${card.href ? html`<a class="card" href=${card.href}
    aria-label=${hasCopy ? nothing : card.alt || fallback}>${content}</a>` :
    html`<article class="card">${content}</article>`}</li>`;
}

export default class FeaturedCards extends RihannaSection<CardSettings> {
  static styles = [RihannaSection.styles, contentSectionStyles, sliderStyles, visualLinkStyles];
  private rail = new BundleRail(this, () => enabled(this.config?.autoplay ?? false));

  protected render() {
    const config = this.config ?? {};
    const lang = this.language;
    const items = readCards(config.links, lang, this.ownerDocument.baseURI);
    if (!items.length) return nothing;
    const { preset, rail } = cardLayout(config, items.length);
    const title = translated(config.title, lang);
    const description = translated(config.description, lang);
    const words = labels[lang];
    const cards = items.map((card, i) => cardItem(card, words.open + ' ' + (i + 1)));
    const { section_color_mode, section_heading_color, section_text_color, section_light_background } = config;
    return this.frame(html`<div class="featured" data-preset=${preset}
      data-mini-columns=${preset === 'mini-horizontal-cards' ? selected(config.mini_horizontal_columns) || '4' : nothing}
      data-mobile=${rail ? selected(config.mobile_cards) || 'one' : nothing}
      ?data-centered=${enabled(config.center_header ?? false)} style=${styleMap({ '--count': String(items.length) })}>
      ${title || description ? html`<header>
        ${title ? html`<h2>${title}</h2>` : nothing}
        ${description ? html`<p>${description}</p>` : nothing}
      </header>` : nothing}
      ${rail ? renderRail(this.rail, cards, 'featured-cards', words, enabled(config.autoplay ?? false)) : html`<ul class="cards">${cards}</ul>`}
    </div>`, title || words.group, {
      fullWidth: true, design: { section_color_mode, section_heading_color, section_text_color, section_light_background },
    });
  }
}
