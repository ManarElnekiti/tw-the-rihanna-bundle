import { css, html, LitElement, nothing, type CSSResultGroup, type PropertyValues } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { storeHomeLabel, storeLogoLabel } from './translations';
import { styleMap } from 'lit/directives/style-map.js';
import { designTokens, type SectionColorDefaults, type SectionDesign } from './section-design';
import { DarkLandingCanvas } from './landing-canvas';
import { selected, translated, actionUrl, logoUrl, webUrl, type ActionSettings, type Language, type LogoImage, type Store } from './settings';

// The visitor switch is shared across separately loaded sections in this document.
type Mode = 'light' | 'dark';
const appearanceKey = Symbol.for('manarstudio.rihanna.visitor-appearance');
const modeChanged = 'rihanna-mode-changed';
type Appearance = { mode?: Mode; openings: Set<HTMLElement>; canvas?: DarkLandingCanvas };

export abstract class RihannaSection<T extends ActionSettings> extends LitElement {
  static properties = { config: { type: Object } };
  declare config?: T & SectionDesign;
  protected readonly failedImages = new Set<string>();
  private readonly media = window.matchMedia('(prefers-color-scheme: dark)');
  private readonly refresh = () => this.requestUpdate();
  private readonly observer = new MutationObserver(records => {
    const root = this.ownerDocument.documentElement;
    if (records.some(r => r.target === root && r.attributeName === 'data-theme' && r.oldValue !== root.dataset.theme)) {
      this.setMode(undefined);
    }
    this.refresh();
  });

  protected get appearance(): Appearance {
    const doc = this.ownerDocument as Document & { [appearanceKey]?: Appearance };
    return doc[appearanceKey] ??= { openings: new Set() };
  }

  protected setMode(mode: Mode | undefined) {
    if (this.appearance.mode === mode) return;
    this.appearance.mode = mode;
    this.ownerDocument.dispatchEvent(new Event(modeChanged));
  }

  protected get language(): Language {
    const root = this.ownerDocument.documentElement;
    const lang = this.lang || root.lang || (root.dir === 'ltr' ? 'en' : 'ar');
    return lang.toLowerCase().startsWith('ar') ? 'ar' : 'en';
  }
  protected get dark() {
    const { documentElement, body } = this.ownerDocument;
    const mode = this.appearance.mode ?? documentElement.dataset.theme;
    if (mode === 'dark' || mode === 'light') return mode === 'dark';
    if (body?.classList.contains('color-mode-dark')) return true;
    if (body?.classList.contains('color-mode-light')) return false;
    return this.media.matches;
  }

  connectedCallback() {
    super.connectedCallback();
    this.ownerDocument.addEventListener(modeChanged, this.refresh);
    this.observer.observe(this.ownerDocument.documentElement, { attributeFilter: ['lang', 'dir', 'data-theme', 'style', 'class'], attributeOldValue: true });
    if (this.ownerDocument.body) this.observer.observe(this.ownerDocument.body, { attributeFilter: ['class', 'style'] });
    this.observer.observe(this, { attributeFilter: ['lang', 'dir', 'style'] });
    this.media.addEventListener('change', this.refresh);
    this.refresh();
  }

  disconnectedCallback() {
    this.appearance.canvas?.setSection(this, false);
    this.ownerDocument.removeEventListener(modeChanged, this.refresh);
    this.observer.disconnect();
    this.media.removeEventListener('change', this.refresh);
    super.disconnectedCallback();
  }

  protected updated() {
    const dark = this.isConnected && this.dark && !!this.renderRoot.querySelector('section');
    if (dark) this.appearance.canvas ??= new DarkLandingCanvas(this.ownerDocument);
    this.appearance.canvas?.setSection(this, dark);
  }

  protected willUpdate(changes: PropertyValues) {
    if (changes.has('config')) this.failedImages.clear();
  }

  protected handleImageError(event: Event) {
    const image = event.currentTarget as HTMLImageElement;
    if (!this.renderRoot.contains(image)) return;
    this.failedImages.add(image.currentSrc || image.src);
    this.requestUpdate();
  }

  protected renderStoreLogo(store: Store | undefined, loading: 'eager' | 'lazy', overrides: (LogoImage | undefined)[] = []) {
    const src = [...overrides, store?.logo]
      .map(image => logoUrl(image, this.ownerDocument.baseURI))
      .find(url => url && !this.failedImages.has(url));
    if (!src) return nothing;

    const alt = translated(store?.name, this.language) || storeLogoLabel[this.language];
    const logo = keyed(src, html`<img class="brand-logo" src=${src} alt=${alt} loading=${loading} decoding="async"
      @error=${this.handleImageError}>`);

    const url = store?.url;
    const home = typeof url === 'string' && /^https?:\/\//i.test(url.trim())
      ? webUrl(url, this.ownerDocument.baseURI) : '';
    return home ? html`<a class="brand-link" href=${home} aria-label=${storeHomeLabel[this.language]}>${logo}</a>` : logo;
  }

  protected get primaryLink() {
    const label = translated(this.config?.action_label, this.language);
    const href = actionUrl(this.config?.action_url, this.ownerDocument.baseURI);
    return label && href ? { label, href } : undefined;
  }

  protected renderAction(link = this.primaryLink) {
    return link ? html`<a class="action" href=${link.href}>${link.label}</a>` : nothing;
  }

  protected frame(content: unknown, label: string, options: {
    design?: SectionDesign; fullWidth?: boolean; colorDefaults?: SectionColorDefaults; palette?: ReturnType<typeof designTokens>;
  } = {}) {
    const { design = this.config, fullWidth = false } = options;
    return html`<section lang=${this.language} dir=${this.language === 'ar' ? 'rtl' : 'ltr'}
      aria-label=${label} data-mode=${this.dark ? 'dark' : 'light'} ?data-glass=${!fullWidth && selected(design?.surface) === 'glass'}
      ?data-outline=${selected(design?.section_button_style) === 'outlined'}
      style=${styleMap(options.palette ?? designTokens(this, this.dark, design, options.colorDefaults))}>
      ${fullWidth ? content : html`<div class="inner">${content}</div>`}
    </section>`;
  }

  static styles: CSSResultGroup = css`
    :host { display: block; font: inherit; }
    *, *::before, *::after { box-sizing: border-box; }
    section {
      --rb-banner-min-height: clamp(23rem, 44cqi, 42rem);
      color: var(--rb-copy); background: var(--rb-surface); padding-inline: clamp(.875rem, 4%, 3rem);
    }
    .inner {
      padding-block: 1rem;
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .65rem 1.25rem;
      overflow-wrap: anywhere;
    }
    [data-glass] { padding-block: .625rem; }
    [data-glass][data-mode="light"] { background-color: #fff; }
    [data-glass] .inner {
      padding-inline: clamp(.5rem, 2.5vw, 2rem); border: 1px solid var(--rb-panel-border); border-radius: 1.25rem;
    }
    [data-glass][data-mode="light"] .inner {
      background-color: var(--rb-surface);
    }
    @supports (backdrop-filter: blur(16px)) {
      [data-glass][data-mode="light"] .inner {
        background-image: linear-gradient(110deg, color-mix(in srgb, var(--rb-accent) 4%, transparent), transparent);
        backdrop-filter: blur(16px);
      }
    }
    [data-glass][data-mode="dark"] .inner {
      background: #1b1c21;
      box-shadow: inset 0 2px 5px rgb(0 0 0 / .4), 0 1px 0 rgb(255 255 255 / .07);
    }
    .brand-link { display: inline-grid; place-items: center; grid-template-columns: minmax(0, 1fr); min-inline-size: 44px; max-inline-size: 100%; }
    .action {
      display: inline-flex; align-items: center; justify-content: center;
      min-block-size: 2.75rem; max-inline-size: 100%; padding: .45rem 1.25rem;
      border-radius: 999px; border: 1px solid var(--rb-outline); font: inherit;
      font-weight: 600; cursor: pointer; text-decoration: none; text-align: center;
      color: var(--rb-on-button); background: var(--rb-button);
    }
    [data-outline] .action { color: var(--rb-outline); background: var(--rb-surface); }
    :is(a, button):focus-visible { outline: 2px solid var(--rb-outline); outline-offset: 3px; }
    @media (hover: hover) {
      .action:hover { box-shadow: 0 2px 5px color-mix(in srgb, var(--rb-accent) 22%, transparent); }
      @media (prefers-reduced-motion: no-preference) {
        .action { transition: transform .16s ease, box-shadow .16s ease; }
        .action:hover { transform: translateY(-2px); }
        .action:active { transform: none; }
      }
    }
    p { margin: 0; line-height: 1.55; }
  `;
}
