import { designTokens, hex, onColor, parseColor, readable, type RGB, type SectionDesign } from '../../shared/section-design';
import {
  collectionDestination, collectionImage, optionalText, selected, type ActionSettings, type Language, type Translation,
} from '../../shared/settings';

type GallerySlot = 'photo-1' | 'photo-2' | 'photo-3';
type LinkField = 'feature_url' | 'story_url' | 'offer_url';
type TextField = 'eyebrow' | 'title' | 'feature_title' | 'story_title' | 'story_link_label' | 'offer_value' | 'offer_caption';
type ImageField = 'feature_image' | 'story_image' | 'photo_1' | 'photo_2' | 'photo_3';

export type BoardSettings = ActionSettings & Partial<Record<TextField, Translation>>
  & Partial<Record<'intro_background' | 'story_background' | 'offer_background', string | null>>
  & Partial<Record<ImageField | LinkField | `${LinkField}__type`, unknown>>;

export interface BoardTile {
  slot: 'intro' | 'feature' | 'story' | 'offer' | GallerySlot;
  image?: ReturnType<typeof collectionImage>;
  title?: string;
  eyebrow?: string;
  href?: string;
  linkLabel?: string;
  value?: string;
  caption?: string;
}

export function boardPalette(host: HTMLElement, dark: boolean, config?: BoardSettings & SectionDesign) {
  const theme = designTokens(host, dark, config);
  const custom = selected(config?.section_color_mode) === 'custom' ? config : undefined;
  // designTokens always returns opaque hex colors for the surface and ink tokens.
  const surface = parseColor(theme['--rb-surface'])!;
  const primary = theme['--rb-button'];
  // A primary matching the section surface needs the theme's contrasting shade to produce distinct cards.
  const accent = parseColor(dark || primary === theme['--rb-surface'] ? theme['--rb-accent'] : primary)!;
  const heading = parseColor(custom?.section_heading_color) ?? parseColor(theme['--rb-heading'])!;
  const copy = parseColor(custom?.section_text_color) ?? parseColor(theme['--rb-copy'])!;
  const link = parseColor(custom?.section_link_color) ?? parseColor(theme['--rb-link'])!;
  const background = (setting: string | null | undefined, grade: number, darkWeight: number): RGB => {
    const picked = parseColor(setting);
    if (picked && !dark) return picked;
    const color = picked ?? accent;
    const weight = picked ? darkWeight : grade;
    return surface.map((channel, i) => Math.round(channel + (color[i] - channel) * weight)) as RGB;
  };
  const intro = background(custom?.intro_background, .14, .38);
  const story = background(custom?.story_background, .07, .38);
  const offer = background(custom?.offer_background, dark ? .68 : 1, .68);
  return {
    ...theme,
    '--board-intro': hex(intro),
    '--board-intro-heading': hex(readable(heading, intro)),
    '--board-intro-copy': hex(readable(copy, intro)),
    '--board-story': hex(story),
    '--board-story-heading': hex(readable(heading, story)),
    '--board-story-link': hex(readable(link, story)),
    '--board-offer': hex(offer),
    '--board-offer-ink': hex(onColor(offer, parseColor(theme['--rb-on-button']))),
  };
}

export function readBoardTiles(config: BoardSettings | undefined, lang: Language, base: string, failedImages?: ReadonlySet<string>) {
  const tiles: BoardTile[] = [];
  if (!config) return tiles;
  const text = (key: TextField) => optionalText(config[key], lang, 'rihanna-inspiration-board', key);
  const link = (key: LinkField) => collectionDestination(config[key], config[`${key}__type`], base);
  const image = (key: ImageField) => {
    const upload = collectionImage(config[key], lang, base);
    return upload.src && !failedImages?.has(upload.src) ? upload : undefined;
  };
  const addPhoto = (slot: GallerySlot, key: ImageField) => {
    const upload = image(key);
    if (upload) tiles.push({ slot, image: upload });
  };

  const title = text('title'), eyebrow = text('eyebrow');
  if (title || eyebrow) tiles.push({ slot: 'intro', title, eyebrow });

  const featureTitle = text('feature_title'), featureImage = image('feature_image');
  if (featureImage || featureTitle) {
    tiles.push({ slot: 'feature', title: featureTitle, image: featureImage,
      href: featureTitle || featureImage?.alt ? link('feature_url') : undefined });
  }

  const storyTitle = text('story_title'), storyImage = image('story_image');
  const storyHref = link('story_url'), linkLabel = text('story_link_label');
  if (storyTitle || storyImage || (storyHref && linkLabel)) {
    tiles.push({ slot: 'story', title: storyTitle, image: storyImage,
      href: storyHref,
      linkLabel: storyHref && linkLabel ? linkLabel : undefined });
  }

  addPhoto('photo-1', 'photo_1');
  addPhoto('photo-2', 'photo_2');
  const value = text('offer_value'), caption = text('offer_caption');
  if (value || caption) tiles.push({ slot: 'offer', value, caption, href: link('offer_url') });
  addPhoto('photo-3', 'photo_3');
  return tiles;
}
