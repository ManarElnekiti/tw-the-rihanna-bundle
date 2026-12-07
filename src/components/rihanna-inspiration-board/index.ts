import { html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { contentSectionStyles } from '../../shared/content-section-styles';
import { RihannaSection } from '../../shared/section';
import { readBoardTiles, type BoardSettings, type BoardTile } from './settings';
import { inspirationBoardStyles } from './styles';

const labels = {
  ar: { section: 'لوحة الإلهام', tiles: 'بطاقات لوحة الإلهام' },
  en: { section: 'Inspiration Board', tiles: 'Inspiration board cards' },
};

export default class InspirationBoard extends RihannaSection<BoardSettings> {
  static styles = [RihannaSection.styles, contentSectionStyles, inspirationBoardStyles];

  private renderTile(tile: BoardTile) {
    const { image, slot } = tile;
    const photo = image ? keyed(image.src, html`<img class=${slot === 'story' ? 'thumb' : 'photo-img'}
      src=${image.src} alt=${image.alt} loading="lazy" decoding="async" @error=${this.handleImageError}>`) : nothing;
    let content;
    switch (slot) {
      case 'intro':
        content = html`${tile.eyebrow ? html`<p class="eyebrow">${tile.eyebrow}</p>` : nothing}
          ${tile.title ? html`<h2>${tile.title}</h2>` : nothing}`;
        break;
      case 'feature':
        content = html`${photo}${tile.title ? html`<h3 class="caption">${tile.title}</h3>` : nothing}`;
        break;
      case 'story':
        content = html`${photo}${tile.title || tile.linkLabel ? html`<div class="story-copy">
          ${tile.title ? html`<h3>${tile.title}</h3>` : nothing}
          ${tile.linkLabel ? html`<span class="story-link">${tile.linkLabel}
            <span aria-hidden="true">${this.language === 'ar' ? '←' : '→'}</span></span>` : nothing}
        </div>` : nothing}`;
        break;
      case 'offer':
        content = html`${tile.value ? html`<bdi class="offer-value">${tile.value}</bdi>` : nothing}
          ${tile.caption ? html`<p class="offer-caption">${tile.caption}</p>` : nothing}`;
        break;
      default:
        content = photo;
    }
    return tile.href
      ? html`<a class="tile" data-slot=${slot} ?data-media=${!!image} href=${tile.href}>${content}</a>`
      : html`<div class="tile" data-slot=${slot} ?data-media=${!!image}>${content}</div>`;
  }

  protected render() {
    const lang = this.language;
    const tiles = readBoardTiles(this.config, lang, this.ownerDocument.baseURI, this.failedImages);
    if (!tiles.length) return nothing;
    const words = labels[lang];
    return this.frame(html`<div class="board" ?data-complete=${tiles.length === 7}
      role="group" aria-label=${words.tiles} tabindex=${tiles.length > 1 ? '0' : nothing}>
      ${tiles.map(tile => this.renderTile(tile))}
    </div>`, tiles.find(tile => tile.slot === 'intro')?.title || words.section, { fullWidth: true });
  }
}
