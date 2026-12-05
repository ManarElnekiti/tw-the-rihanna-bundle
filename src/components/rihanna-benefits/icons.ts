const fontName = 'sallaicons';
const isIconFont = (family: string) => family.replace(/["']/g, '').toLowerCase() === fontName;

// The shadow stylesheet supplies glyph selectors. Some browsers only register
// the font at document scope, even when the shadow stylesheet has loaded.
export async function prepareIconFont(link: HTMLLinkElement): Promise<boolean> {
  const fonts = link.ownerDocument.fonts;
  let added: FontFace | undefined;
  try {
    const existing = Array.from(fonts).find(font => isIconFont(font.family));
    if (existing) {
      await existing.load();
      return true;
    }
    const face = Array.from(link.sheet?.cssRules ?? []).find((rule): rule is CSSFontFaceRule =>
      rule instanceof CSSFontFaceRule && isIconFont(rule.style.getPropertyValue('font-family')));
    if (!face) return false;
    const source = face.style.getPropertyValue('src').replace(/url\((["']?)(.*?)\1\)/gi,
      (_, _quote, url: string) => `url("${new URL(url, link.href).href}")`);
    added = new FontFace(fontName, source);
    fonts.add(added);
    await added.load();
    return true;
  } catch {
    if (added) fonts.delete(added);
    return false;
  }
}
