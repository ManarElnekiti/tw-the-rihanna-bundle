import {
  collectionDestination, collectionImage, translated, type ActionSettings, type Language, type Translation,
} from '../../shared/settings';

type GallerySlot = 'photo-1' | 'photo-2' | 'photo-3';
type LinkField = 'feature_url' | 'story_url' | 'offer_url';
type TextField = 'eyebrow' | 'title' | 'feature_title' | 'story_title' | 'story_link_label' | 'offer_value' | 'offer_caption';
type ImageField = 'feature_image' | 'story_image' | 'photo_1' | 'photo_2' | 'photo_3';

export type BoardSettings = ActionSettings & Partial<Record<TextField, Translation>>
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

export function readBoardTiles(config: BoardSettings | undefined, lang: Language, base: string, failedImages?: ReadonlySet<string>) {
  const tiles: BoardTile[] = [];
  if (!config) return tiles;
  const text = (key: TextField) => translated(config[key], lang);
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
    tiles.push({ slot: 'story', title: storyTitle, image: storyImage, href: storyHref,
      linkLabel: storyHref ? linkLabel || (lang === 'ar' ? 'اقرأ القصة' : 'Read the story') : undefined });
  }

  addPhoto('photo-1', 'photo_1');
  addPhoto('photo-2', 'photo_2');
  const value = text('offer_value'), caption = text('offer_caption');
  if (value || caption) tiles.push({ slot: 'offer', value, caption, href: link('offer_url') });
  addPhoto('photo-3', 'photo_3');
  return tiles;
}
