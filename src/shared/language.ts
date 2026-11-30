import { html, nothing, type LitElement } from 'lit';
import { webUrl, type Language } from './settings';

const modalTag = 'salla-localization-modal';
const globe = html`<svg width="20" height="20" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true" focusable="false">
  <circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>
</svg>`;
type LanguageModal = HTMLElement & { open?: () => Promise<boolean> };

export function watchNativeLanguageControl(host: LitElement) {
  if (customElements.get(modalTag)) return;
  const ref = new WeakRef(host);
  customElements.whenDefined(modalTag).then(() => ref.deref()?.requestUpdate());
}

export function languageAction(doc: Document, current: Language) {
  const next = current === 'ar' ? 'en' : 'ar';
  const switchLabel = current === 'ar' ? 'التبديل إلى الإنجليزية' : 'Switch to Arabic';
  const preview = doc.documentElement.hasAttribute('data-rihanna-language-preview');
  const alternate = Array.from(doc.head.querySelectorAll<HTMLLinkElement>('link[rel~="alternate"][hreflang]'))
    .find(link => link.hreflang.toLowerCase().split('-')[0] === next);
  const href = alternate && webUrl(alternate.href, doc.baseURI);
  if (!preview && href) return html`<a class="mode language" hreflang=${next} href=${href}
    aria-label=${switchLabel} title=${switchLabel}>${globe}</a>`;

  if (!preview && !customElements.get(modalTag)) return nothing;
  const open = () => {
    if (preview) {
      doc.dispatchEvent(new Event('rihanna-preview-language'));
      return;
    }
    let modal = doc.querySelector<LanguageModal>(modalTag);
    if (!modal) {
      modal = doc.createElement(modalTag) as LanguageModal;
      doc.body.append(modal);
    }
    void modal.open?.();
  };
  // The native dialog may support more than the two bundle languages.
  const label = preview ? switchLabel : (current === 'ar' ? 'اختيار اللغة' : 'Choose language');
  return html`<button type="button" class="mode language" aria-label=${label} title=${label}
    @click=${open}>${globe}</button>`;
}
