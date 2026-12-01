import { darkPageBackground } from './section-design';

type Page = { slug?: string };
type PageListener = (page?: Page) => void;
type BundleWindow = Window & {
  Salla?: {
    config?: { get(key: string): unknown };
    event?: { on?(name: string, listener: PageListener): void; off?(name: string, listener: PageListener): void };
  };
  twilightDemoOptions?: { isPublicPreview?: boolean };
};

// One removable stylesheet covers the gaps between sections and the unused viewport.
export class DarkLandingCanvas {
  private readonly sections = new Set<HTMLElement>();
  private readonly view: BundleWindow | null;
  private readonly style: HTMLStyleElement;

  constructor(private readonly doc: Document) {
    this.view = doc.defaultView;
    this.style = doc.createElement('style');
    this.style.textContent = `:root, body { background-color: ${darkPageBackground} !important; }`;
  }

  private readonly onPage: PageListener = page => {
    const slug = page ? page.slug : this.view?.Salla?.config?.get('page.slug');
    // Salla's local and public previews put the grid in a separate content document.
    const preview = typeof this.view?.twilightDemoOptions?.isPublicPreview === 'boolean'
      && this.doc.getElementById('componentsGrid') && this.doc.querySelector('script[demo-mode]');
    if (this.sections.size && (slug === 'landing-page' || preview)) {
      if (!this.style.isConnected) this.doc.head.append(this.style);
    } else {
      this.style.remove();
    }
  };

  setSection(section: HTMLElement, dark: boolean) {
    if (dark === this.sections.has(section)) return;
    if (dark) {
      this.sections.add(section);
      if (this.sections.size === 1) {
        this.onPage();
        this.view?.Salla?.event?.on?.('page::view', this.onPage);
      }
    } else {
      this.sections.delete(section);
      if (!this.sections.size) {
        this.view?.Salla?.event?.off?.('page::view', this.onPage);
        this.style.remove();
      }
    }
  }
}
