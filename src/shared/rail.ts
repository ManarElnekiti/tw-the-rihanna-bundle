import { html, nothing, svg, type LitElement, type ReactiveController, type TemplateResult } from 'lit';
import { sliderChevron } from './rail-styles';

export class BundleRail implements ReactiveController {
  previous = false;
  next = false;
  paused = false;
  reducedMotion = false;
  private list?: HTMLElement;
  private size?: ResizeObserver;
  private visibility?: IntersectionObserver;
  private motion?: MediaQueryList;
  private visible = false;
  private timer?: ReturnType<typeof setTimeout>;

  constructor(private host: LitElement, private autoplay: () => boolean) {
    host.addController(this);
  }

  hostConnected() {
    this.motion = this.host.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.motion?.addEventListener('change', this.updateMotion);
    this.updateMotion();
    this.host.ownerDocument.addEventListener('visibilitychange', this.schedule);
  }

  hostUpdated() {
    const list = this.host.renderRoot.querySelector<HTMLElement>('.rb-slider') ?? undefined;
    if (list !== this.list) {
      this.release();
      this.list = list;
      this.paused = false;
      if (list) {
        this.size = new ResizeObserver(this.measure);
        this.size.observe(list);
        this.visibility = new IntersectionObserver(([entry]) => {
          this.visible = entry.isIntersecting;
          this.schedule();
        });
        this.visibility.observe(list);
      }
    }
    this.measure();
    this.schedule();
  }

  hostDisconnected() {
    this.release();
    this.motion?.removeEventListener('change', this.updateMotion);
    this.host.ownerDocument.removeEventListener('visibilitychange', this.schedule);
  }

  private release() {
    clearTimeout(this.timer);
    this.size?.disconnect();
    this.visibility?.disconnect();
    this.list = undefined;
    this.visible = false;
  }

  private updateMotion = () => {
    this.reducedMotion = !!this.motion?.matches;
    this.host.requestUpdate();
    this.schedule();
  };

  measure = () => {
    const list = this.list;
    const offset = list ? Math.abs(list.scrollLeft) : 0;
    const previous = offset > 1;
    const next = !!list && list.scrollWidth - list.clientWidth - offset > 1;
    if (previous !== this.previous || next !== this.next) {
      this.previous = previous;
      this.next = next;
      this.host.requestUpdate();
    }
  };

  move(step: number) {
    const list = this.list;
    const card = list?.firstElementChild;
    if (!list || !card) return;
    const style = getComputedStyle(list);
    const width = card.getBoundingClientRect().width + parseFloat(style.columnGap);
    list.scrollBy({ left: step * width * (style.direction === 'rtl' ? -1 : 1) });
  }

  keydown = (event: KeyboardEvent) => {
    if (event.target !== this.list || !this.list || event.altKey || event.ctrlKey || event.metaKey) return;
    const rtl = getComputedStyle(this.list).direction === 'rtl';
    switch (event.key) {
      case 'ArrowLeft': this.move(rtl ? 1 : -1); break;
      case 'ArrowRight': this.move(rtl ? -1 : 1); break;
      case 'Home': this.list.scrollTo({ left: 0 }); break;
      case 'End': this.list.scrollTo({ left: this.list.scrollWidth * (rtl ? -1 : 1) }); break;
      default: return;
    }
    event.preventDefault();
  };

  toggle = () => {
    this.paused = !this.paused;
    this.host.requestUpdate();
  };

  schedule = () => {
    clearTimeout(this.timer);
    const group = this.list?.closest('.rail');
    if (!group || !this.autoplay() || this.paused || this.reducedMotion || !this.visible ||
        this.host.ownerDocument.hidden || (!this.previous && !this.next) ||
        group.matches(':hover, :focus-within')) return;
    this.timer = setTimeout(() => {
      if (this.next) this.move(1);
      else this.list?.scrollTo({ left: 0 });
      this.schedule();
    }, 7000);
  };
}

interface RailLabels {
  group: string;
  prev: string;
  next: string;
  play: string;
  pause: string;
}

export function renderRail(rail: BundleRail, cards: TemplateResult[], id: string, labels: RailLabels, autoplay: boolean) {
  const canScroll = rail.previous || rail.next;
  return html`<div class="rail" @pointerenter=${rail.schedule} @pointerleave=${rail.schedule}
    @focusin=${rail.schedule} @focusout=${() => queueMicrotask(rail.schedule)}>
    <div class="rb-slider-frame">
      <ul id="${id}" class="rb-slider" tabindex=${canScroll ? 0 : -1}
        aria-label=${labels.group} @keydown=${rail.keydown} @scroll=${rail.measure}>${cards}</ul>
      ${canScroll ? html`<div class="rb-slider-arrows">
        <button type="button" class="rb-slider-arrow" data-step="prev" aria-label=${labels.prev}
          aria-controls="${id}" ?disabled=${!rail.previous} @click=${() => rail.move(-1)}>${sliderChevron}</button>
        <button type="button" class="rb-slider-arrow" data-step="next" aria-label=${labels.next}
          aria-controls="${id}" ?disabled=${!rail.next} @click=${() => rail.move(1)}>${sliderChevron}</button>
      </div>` : nothing}
    </div>
    ${canScroll && autoplay && !rail.reducedMotion ? html`<button type="button" class="playback"
      aria-controls="${id}" aria-label=${rail.paused ? labels.play : labels.pause} @click=${rail.toggle}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        ${rail.paused ? svg`<path d="M4 2l9 6-9 6z"/>` : svg`<path d="M3 2h3v12H3zm7 0h3v12h-3z"/>`}
      </svg></button>` : nothing}
  </div>`;
}
