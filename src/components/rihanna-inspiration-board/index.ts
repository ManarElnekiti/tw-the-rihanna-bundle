import { html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { contentSectionStyles } from '../../shared/content-section-styles';
import { RihannaSection } from '../../shared/section';
import { boardPalette, readBoardTiles, type BoardSettings, type BoardTile } from './settings';
import { inspirationBoardStyles } from './styles';

const labels = {
  ar: { section: 'شبكة الصور', tiles: 'بطاقات شبكة الصور', gallery: 'العنوان والصور', editorial: 'التفاصيل والعرض', details: 'عرض التفاصيل' },
  en: { section: 'Photo Grid', tiles: 'Photo grid cards', gallery: 'Headline and photos', editorial: 'Feature, details and offer', details: 'View details' },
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
        content = html`${photo}${tile.title ? html`<h3 class="caption"><span>${tile.title}</span></h3>` : nothing}`;
        break;
      case 'story':
        content = html`${photo}${tile.title || tile.linkLabel ? html`<div class="story-copy">
          ${tile.title ? html`<h3>${tile.title}</h3>` : nothing}
          ${tile.linkLabel ? html`<span class="story-link">${tile.linkLabel}
            <span aria-hidden="true">${this.language === 'ar' ? '←' : '→'}</span></span>` : nothing}
        </div>` : nothing}`;
        break;
      case 'offer':
        content = html`${tile.value ? html`<div class="offer-value"><bdi>${tile.value}</bdi></div>` : nothing}
          ${tile.caption ? html`<p class="offer-caption">${tile.caption}</p>` : nothing}`;
        break;
      default:
        content = photo;
    }
    return tile.href
      ? html`<a class="tile" data-slot=${slot} ?data-media=${!!image} href=${tile.href}
          aria-label=${slot === 'story' && !tile.title && !tile.linkLabel && !image?.alt ? labels[this.language].details : nothing}
        >${content}</a>`
      : html`<div class="tile" data-slot=${slot} ?data-media=${!!image}>${content}</div>`;
  }

  private renderPanel(kind: 'gallery' | 'editorial', tiles: BoardTile[]) {
    if (!tiles.length) return nothing;
    const complete = tiles.length === (kind === 'gallery' ? 3 : 4);
    return html`<div class="panel" data-panel=${kind} ?data-complete=${complete}
      role="group" aria-label=${labels[this.language][kind]}>
      ${tiles.map(tile => this.renderTile(tile))}
    </div>`;
  }

  protected render() {
    const lang = this.language;
    const tiles = readBoardTiles(this.config, lang, this.ownerDocument.baseURI, this.failedImages);
    if (!tiles.length) return nothing;
    const words = labels[lang];
    const gallery: BoardTile[] = [];
    const editorial: BoardTile[] = [];
    for (const tile of tiles) {
      if (tile.slot === 'intro' || tile.slot === 'photo-1' || tile.slot === 'photo-2') {
        gallery.push(tile);
      } else {
        editorial.push(tile);
      }
    }
    return this.frame(html`<div class="board" ?data-complete=${tiles.length === 7}
      role="group" aria-label=${words.tiles} tabindex=${gallery.length && editorial.length ? '0' : nothing}>
      ${this.renderPanel('gallery', gallery)}
      ${this.renderPanel('editorial', editorial)}
    </div>`, tiles.find(tile => tile.slot === 'intro')?.title || words.section, {
      fullWidth: true, palette: boardPalette(this, this.dark, this.config),
    });
  }
}
