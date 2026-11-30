import { html, nothing, type LitElement } from 'lit';
import { webUrl, type Language } from './settings';

const modalTag = 'salla-localization-modal';
type LanguageModal = HTMLElement & { open?: () => Promise<boolean> };

export function watchNativeLanguageControl(host: LitElement) {
  if (customElements.get(modalTag)) return;
  const ref = new WeakRef(host);
  customElements.whenDefined(modalTag).then(() => ref.deref()?.requestUpdate());
}

export function languageAction(doc: Document, current: Language) {
  const next = current === 'ar' ? 'en' : 'ar';
  const label = next === 'en' ? 'English' : 'العربية';
  const preview = doc.documentElement.hasAttribute('data-rihanna-language-preview');
  const alternate = Array.from(doc.head.querySelectorAll<HTMLLinkElement>('link[rel~="alternate"][hreflang]'))
    .find(link => link.hreflang.toLowerCase().split('-')[0] === next);
  const href = alternate && webUrl(alternate.href, doc.baseURI);
  if (!preview && href) return html`<a class="mode language" lang=${next} hreflang=${next} href=${href}>${label}</a>`;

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
  const text = preview ? label : (current === 'ar' ? 'اللغة' : 'Language');
  return html`<button type="button" class="mode language" lang=${preview ? next : current} @click=${open}>${text}</button>`;
}
