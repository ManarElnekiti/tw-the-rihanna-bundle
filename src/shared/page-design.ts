import type { LitElement } from 'lit';
import { selected, type Choice } from './settings';

export interface DesignSettings {
  page_color_mode?: Choice;
  page_heading_color?: string;
  page_subheading_color?: string;
  page_button_color?: string;
  page_button_style?: Choice;
  custom_light_background?: boolean | 'true' | 'false';
  page_light_background?: string;
}

export interface SectionColors {
  section_color_overrides?: Choice;
  section_text_color?: string | null;
  section_button_color?: string | null;
  section_light_background?: string | null;
}

type Mode = 'light' | 'dark';

// The SDK preview has separate editor and content documents. Only the latter
// owns a canvas. A missing or unknown storefront page slug stays section-scoped.
function hasLandingCanvas(doc: Document) {
  const view = doc.defaultView as (Window & {
    Salla?: { config?: { get?: (key: string) => unknown } };
    twilightDemoOptions?: { isPublicPreview?: boolean };
  }) | null;
  if (view?.Salla?.config?.get?.('page.slug') === 'landing-page') return true;
  return typeof view?.twilightDemoOptions?.isPublicPreview === 'boolean'
    && !!doc.getElementById('componentsGrid') && !!doc.querySelector('script[demo-mode]');
}

class PageDesign {
  readonly sections = new Set<LitElement>();
  readonly providers = new Map<LitElement, DesignSettings>();
  mode?: Mode;
  private canvasStyle?: HTMLStyleElement;

  syncCanvas(doc: Document, dark: boolean) {
    const background = !dark && hasLandingCanvas(doc) ? lightBackground(this.settings) : undefined;
    if (!background) {
      this.canvasStyle?.remove();
      this.canvasStyle = undefined;
      return;
    }
    const css = `:root, :root body { background-color: ${hex(background)}; }`;
    this.canvasStyle ??= doc.createElement('style');
    if (this.canvasStyle.textContent !== css) this.canvasStyle.textContent = css;
    if (!this.canvasStyle.isConnected) doc.head.append(this.canvasStyle);
  }

  settingsFor(host: LitElement) {
    return hasLandingCanvas(host.ownerDocument) ? this.settings : this.providers.get(host);
  }

  get settings() {
    let first: LitElement | undefined;
    for (const host of this.providers.keys()) {
      if (!first || (host.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING)) first = host;
    }
    return first && this.providers.get(first);
  }

  refresh() {
    for (const section of this.sections) section.requestUpdate();
  }

  remove(host: LitElement) {
    this.sections.delete(host);
    if (this.providers.delete(host)) {
      if (!this.providers.size) {
        this.mode = undefined;
        this.syncCanvas(host.ownerDocument, false);
      }
      this.refresh();
    }
  }
}

// Salla can load the two entries separately. All Rihanna sections in this document
// share one registry, including when the preview and storefront use different bundles.
const pageKey = Symbol.for('manarstudio.rihanna.landing-page-design.v2');
export function pageDesign(doc: Document): PageDesign {
  const page = doc as Document & { [pageKey]?: PageDesign };
  return page[pageKey] ??= new PageDesign();
}

type RGB = [number, number, number];
const hex = (rgb: RGB) => '#' + rgb.map(channel => channel.toString(16).padStart(2, '0')).join('');

function parseColor(input?: string | null): RGB | undefined {
  if (typeof input !== 'string') return;
  const value = input.trim();
  const match = /^#([a-f\d]{3}|[a-f\d]{6})$/i.exec(value);
  if (match) {
    const digits = match[1].length === 3 ? [...match[1]].map(d => d + d).join('') : match[1];
    return [0, 2, 4].map(i => parseInt(digits.slice(i, i + 2), 16)) as RGB;
  }
  const channels = /^rgb\(\s*(\d{1,3})[,\s]+(\d{1,3})[,\s]+(\d{1,3})\s*\)$/i.exec(value);
  if (channels && channels.slice(1).every(v => Number(v) <= 255)) return channels.slice(1).map(Number) as RGB;
}

function lightBackground(settings?: DesignSettings) {
  const enabled = settings?.custom_light_background;
  return (enabled === true || enabled === 'true') ? parseColor(settings?.page_light_background) : undefined;
}

function luminance(rgb: RGB) {
  const [r, g, b] = rgb.map(c => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: RGB, b: RGB) {
  const x = luminance(a) + 0.05, y = luminance(b) + 0.05;
  return Math.max(x, y) / Math.min(x, y);
}

function readable(color: RGB, surface: RGB) {
  if (contrast(color, surface) >= 4.5) return color;
  const target = luminance(surface) > 0.179 ? 0 : 255;
  for (let step = 1; step <= 10; step++) {
    const mixed = color.map(c => Math.round(c + (target - c) * step / 10)) as RGB;
    if (contrast(mixed, surface) >= 4.5) return mixed;
  }
  return [target, target, target] as RGB;
}

export function designTokens(host: HTMLElement, dark: boolean, settings?: DesignSettings, section?: SectionColors) {
  const style = host.ownerDocument.defaultView?.getComputedStyle(host);
  const hostColor = (name: string) => parseColor(style?.getPropertyValue(name));
  const campaign = selected(settings?.page_color_mode) === 'custom' ? settings : undefined;
  const choices = section?.section_color_overrides;
  const overrides = (Array.isArray(choices) ? choices : [choices]).map(selected);
  const localText = overrides.includes('text') ? parseColor(section?.section_text_color) : undefined;
  const localButton = overrides.includes('button') ? parseColor(section?.section_button_color) : undefined;
  const localBackground = overrides.includes('background') ? parseColor(section?.section_light_background) : undefined;
  const customButton = localButton ?? parseColor(campaign?.page_button_color);
  const surface: RGB = dark ? [35, 36, 42] : localBackground
    ?? lightBackground(settings) ?? hostColor('--color-background') ?? [255, 255, 255];
  const storePrimary = hostColor('--color-primary');
  const defaultPrimary: RGB = dark ? [235, 229, 239] : [50, 43, 56];
  const primary = localText ?? parseColor(campaign?.page_heading_color) ?? storePrimary ?? defaultPrimary;
  const secondary = localText ?? parseColor(campaign?.page_subheading_color) ?? hostColor('--color-secondary') ?? (dark ? [203, 196, 210] : [93, 85, 101]);
  const button = customButton ?? storePrimary ?? defaultPrimary;
  const black: RGB = [0, 0, 0], white: RGB = [255, 255, 255];
  const reverse = customButton ? undefined : hostColor('--color-primary-reverse');
  const onButton = reverse && contrast(reverse, button) >= 4.5 ? reverse : contrast(white, button) >= contrast(black, button) ? white : black;
  return {
    '--rb-surface': hex(surface),
    '--rb-heading': hex(readable(primary, surface)),
    '--rb-copy': hex(readable(secondary, surface)),
    '--rb-button': hex(button),
    '--rb-on-button': hex(onButton),
    '--rb-outline': hex(readable(button, surface)),
  };
}
