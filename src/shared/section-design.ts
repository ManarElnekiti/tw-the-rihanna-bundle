import { selected, type Choice } from './settings';

export interface SectionDesign {
  surface?: Choice;
  section_color_mode?: Choice;
  section_heading_color?: string | null;
  section_question_color?: string | null;
  section_text_color?: string;
  section_link_color?: string;
  section_icon_color?: string;
  section_button_color?: string;
  section_light_background?: string;
  section_button_style?: Choice;
}

type RGB = [number, number, number];
const hex = (rgb: RGB) => '#' + rgb.map(channel => channel.toString(16).padStart(2, '0')).join('');
const charcoal: RGB = [35, 36, 42];
const white: RGB = [255, 255, 255];
const lightPrimary: RGB = [50, 43, 56];
export const darkPageBackground = hex(charcoal);
const colorContexts = new WeakMap<Document, CanvasRenderingContext2D>();
const lightStorePalettes = new WeakMap<HTMLElement, { surface: RGB; primary: RGB }>();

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

// Resolve other CSS color spaces to opaque sRGB before calculating contrast.
// Ordinary hex and integer RGB tokens never allocate a canvas.
function resolveHostColor(doc: Document, input: string | undefined): RGB | undefined {
  const value = input?.trim();
  if (!value) return;
  const rgb = parseColor(value);
  if (rgb) return rgb;

  let context = colorContexts.get(doc);
  if (!context) {
    const canvas = doc.createElement('canvas');
    canvas.width = canvas.height = 1;
    context = canvas.getContext('2d', { willReadFrequently: true }) ?? undefined;
    if (!context) return;
    colorContexts.set(doc, context);
  }
  // Invalid assignments leave fillStyle unchanged. Reset to a transparent sentinel.
  context.fillStyle = 'transparent';
  context.fillStyle = value;
  const normalized = parseColor(context.fillStyle);
  if (normalized) return normalized;
  context.clearRect(0, 0, 1, 1);
  context.fillRect(0, 0, 1, 1);
  const [r, g, b, alpha] = context.getImageData(0, 0, 1, 1).data;
  return alpha === 255 ? [r, g, b] : undefined;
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

function readable(color: RGB, surface: RGB, minimumContrast = 4.5) {
  if (contrast(color, surface) >= minimumContrast) return color;
  const target = luminance(surface) > 0.179 ? 0 : 255;
  for (let step = 1; step <= 10; step++) {
    const mixed = color.map(c => Math.round(c + (target - c) * step / 10)) as RGB;
    if (contrast(mixed, surface) >= minimumContrast) return mixed;
  }
  return [target, target, target] as RGB;
}

export function designTokens(host: HTMLElement, dark: boolean, section?: SectionDesign, borderMode?: 'light') {
  const style = host.ownerDocument.defaultView?.getComputedStyle(host);
  const hostColor = (name: string) => {
    const value = style?.getPropertyValue(name).trim();
    return resolveHostColor(host.ownerDocument, value?.toLowerCase() === 'currentcolor' ? style?.color : value);
  };
  const custom = selected(section?.section_color_mode) === 'custom' ? section : undefined;
  const customButton = parseColor(custom?.section_button_color);
  const customSurface = parseColor(custom?.section_light_background);
  const storeSurface = !dark || borderMode === 'light' ? hostColor('--color-background') : undefined;
  const surface = dark ? charcoal : customSurface ?? storeSurface ?? white;
  const storePrimary = hostColor('--color-primary');
  const defaultPrimary: RGB = dark ? [235, 229, 239] : lightPrimary;
  const primary = storePrimary ?? defaultPrimary;
  let borderSurface = surface, borderPrimary = primary;
  if (borderMode === 'light') {
    // Some storefronts replace both theme tokens on a mode switch. Keep this instance's light palette.
    if (!dark) lightStorePalettes.set(host, { surface: storeSurface ?? white, primary: storePrimary ?? lightPrimary });
    const light = lightStorePalettes.get(host);
    borderSurface = customSurface ?? light?.surface ?? (storeSurface && luminance(storeSurface) > .179 ? storeSurface : white);
    borderPrimary = light?.primary ?? storePrimary ?? lightPrimary;
  }
  const borderAccent = parseColor(custom?.section_heading_color) ?? customButton
    ?? parseColor(custom?.section_text_color) ?? borderPrimary;
  const foreground = (value: string | null | undefined, fallback: RGB, darkContrast = 7) => {
    const color = parseColor(value);
    return hex(readable(color ?? fallback, surface, dark && color ? darkContrast : 4.5));
  };
  const secondary = hostColor('--color-secondary') ?? primary;
  const button = customButton ?? primary;
  const black: RGB = [0, 0, 0];
  const reverse = customButton ? undefined : hostColor('--color-primary-reverse');
  const onButton = reverse && contrast(reverse, button) >= 4.5 ? reverse : contrast(white, button) >= contrast(black, button) ? white : black;
  return {
    '--rb-surface': hex(surface),
    '--rb-panel-border': `color-mix(in srgb, ${hex(readable(borderAccent, borderSurface))} 18%, ${hex(borderSurface)})`,
    '--rb-accent': hex(readable(primary, surface)),
    '--rb-heading': foreground(custom?.section_heading_color, primary),
    '--rb-question': foreground(custom?.section_question_color, primary),
    // Longer passages get a lighter reading color than short labels on charcoal.
    '--rb-copy': foreground(custom?.section_text_color, dark ? [226, 225, 229] : [88, 89, 97], 11),
    '--rb-link': foreground(custom?.section_link_color, hostColor('--color-link') ?? secondary),
    '--rb-icon': foreground(custom?.section_icon_color, secondary),
    '--rb-button': hex(button),
    '--rb-on-button': hex(onButton),
    '--rb-outline': hex(readable(button, surface)),
  };
}
