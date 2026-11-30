import { css, html, LitElement, nothing } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import { designTokens, pageDesign } from './page-design';
import { selected, translated, actionUrl, type ActionSettings, type Language } from './settings';

export abstract class RihannaSection<T extends ActionSettings> extends LitElement {
  static properties = { config: { type: Object } };
  declare config?: T;
  private readonly media = window.matchMedia('(prefers-color-scheme: dark)');
  private readonly refresh = () => this.requestUpdate();
  private readonly observer = new MutationObserver(records => {
    const root = this.ownerDocument.documentElement;
    if (records.some(r => r.target === root && r.attributeName === 'data-theme' && r.oldValue !== root.dataset.theme)) {
      this.page.mode = undefined;
    }
    this.refresh();
  });

  protected get page() { return pageDesign(this.ownerDocument); }
  protected get language(): Language {
    const root = this.ownerDocument.documentElement;
    const lang = this.lang || root.lang || (root.dir === 'ltr' ? 'en' : 'ar');
    return lang.toLowerCase().startsWith('ar') ? 'ar' : 'en';
  }
  protected get dark() {
    const mode = this.page.mode ?? this.ownerDocument.documentElement.dataset.theme;
    return mode === 'dark' || (mode !== 'light' && this.media.matches);
  }

  connectedCallback() {
    super.connectedCallback();
    this.page.sections.add(this);
    this.observer.observe(this.ownerDocument.documentElement, { attributeFilter: ['lang', 'dir', 'data-theme', 'style', 'class'], attributeOldValue: true });
    this.observer.observe(this, { attributeFilter: ['lang', 'dir', 'style'] });
    this.media.addEventListener('change', this.refresh);
    this.refresh();
  }

  disconnectedCallback() {
    this.page.remove(this);
    this.observer.disconnect();
    this.media.removeEventListener('change', this.refresh);
    super.disconnectedCallback();
  }

  protected get action() {
    const label = translated(this.config?.action_label, this.language);
    const href = actionUrl(this.config?.action_url, this.ownerDocument.baseURI);
    return label && href ? html`<a class="action" href=${href}>${label}</a>` : nothing;
  }

  protected frame(content: unknown, label: string, glass = false) {
    const settings = this.page.settings;
    return html`<section lang=${this.language} dir=${this.language === 'ar' ? 'rtl' : 'ltr'}
      aria-label=${label} data-mode=${this.dark ? 'dark' : 'light'} ?data-glass=${glass}
      ?data-outline=${selected(settings?.page_button_style) === 'outlined'}
      style=${styleMap(designTokens(this, this.dark, settings))}>
      <div class="inner">${content}</div>
    </section>`;
  }

  static styles = css`
    :host { display: block; font: inherit; }
    *, *::before, *::after { box-sizing: border-box; }
    section { color: var(--rb-copy); background: var(--rb-surface); padding-inline: clamp(0.875rem, 4vw, 3rem); }
    .inner {
      max-inline-size: 72rem; margin-inline: auto; padding-block: .75rem;
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .65rem 1.25rem;
      overflow-wrap: anywhere;
    }
    [data-glass] { padding-block: .5rem; }
    [data-glass] .inner {
      border: 1px solid currentColor; border-color: color-mix(in srgb, var(--rb-heading) 18%, var(--rb-surface));
      border-radius: 1.25rem; padding-inline: clamp(1rem, 3vw, 2rem); background: var(--rb-surface);
    }
    @supports (backdrop-filter: blur(16px)) {
      [data-glass] .inner {
        background: linear-gradient(110deg, color-mix(in srgb, var(--rb-heading) 4%, transparent), transparent),
          color-mix(in srgb, var(--rb-surface) 72%, transparent);
        backdrop-filter: blur(16px);
      }
    }
    .brand, .actions { display: flex; align-items: center; flex-wrap: wrap; gap: .625rem; max-inline-size: 100%; }
    .brand { font-weight: 650; color: var(--rb-heading); }
    .brand img { max-inline-size: min(8rem, 50vw); block-size: 2.25rem; object-fit: contain; }
    .actions { margin-inline-start: auto; }
    .action, .mode {
      display: inline-flex; align-items: center; justify-content: center;
      min-block-size: 2.75rem; max-inline-size: 100%; padding: .45rem 1.25rem;
      border-radius: 999px; border: 1px solid var(--rb-outline); font: inherit;
      font-weight: 600; cursor: pointer; text-decoration: none; text-align: center;
      color: var(--rb-on-button); background: var(--rb-button);
    }
    .mode, [data-outline] .action { color: var(--rb-outline); background: var(--rb-surface); }
    .language { inline-size: auto; padding-inline: .8rem; font-size: .9em; }
    .mode:not(.language) { inline-size: 2.75rem; padding: 0; }
    .action:focus-visible, .mode:focus-visible { outline: 2px solid var(--rb-outline); outline-offset: 3px; }
    @media (hover: hover) {
      .action:hover, .mode:hover { box-shadow: 0 2px 5px color-mix(in srgb, var(--rb-heading) 22%, transparent); }
      @media (prefers-reduced-motion: no-preference) {
        .action, .mode { transition: transform .16s ease, box-shadow .16s ease; }
        .action:hover, .mode:hover { transform: translateY(-2px); }
        .action:active, .mode:active { transform: none; }
      }
    }
    p { margin: 0; line-height: 1.55; }
  `;
}
