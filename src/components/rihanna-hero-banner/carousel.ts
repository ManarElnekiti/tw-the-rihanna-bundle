import type { LitElement, ReactiveController } from 'lit';

export class HeroCarousel implements ReactiveController {
  private index = 0;
  private count = 0;
  private autoplay = false;
  paused = false;

  private group?: HTMLElement;
  private observingAutoplay = false;
  private events?: AbortController;
  private motion?: MediaQueryList;
  private visibility?: IntersectionObserver;
  private inView = false;
  private hovering = false;
  private timer?: ReturnType<typeof setTimeout>;
  private touch?: { id: number; x: number; y: number };
  private suppressClick = false;
  private rotationAtPointerDown?: boolean;

  constructor(private host: LitElement) {
    host.addController(this);
  }

  configure(count: number, autoplay: boolean) {
    if (autoplay !== this.autoplay || count < 2) this.paused = false;
    this.autoplay = autoplay;
    this.count = count;
    this.index = Math.min(this.index, Math.max(0, count - 1));
    return this.index;
  }

  get canRotate() {
    return this.count > 1 && this.autoplay && !this.motion?.matches;
  }

  hostConnected() {
    this.motion = this.host.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)');
    this.host.requestUpdate();
  }

  hostUpdated() {
    const group = this.count > 1 && this.host.isConnected
      ? this.host.renderRoot.querySelector<HTMLElement>('[data-hero-carousel]') ?? undefined : undefined;
    if (group !== this.group || (group && this.autoplay !== this.observingAutoplay)) {
      this.release();
      if (group) this.attach(group);
    }
    this.schedule();
  }

  hostDisconnected() {
    this.release();
  }

  private attach(group: HTMLElement) {
    this.group = group;
    this.events = new AbortController();
    const options = { signal: this.events.signal };
    group.addEventListener('keydown', this.keydown, options);
    group.addEventListener('pointerdown', this.pointerdown, options);
    group.addEventListener('pointerup', this.pointerup, options);
    group.addEventListener('pointercancel', () => { this.touch = undefined; }, options);
    group.addEventListener('click', event => {
      if (this.suppressClick && event.detail > 0) {
        event.preventDefault();
        event.stopPropagation();
      }
      this.suppressClick = false;
    }, { ...options, capture: true });
    this.observingAutoplay = this.autoplay;
    if (!this.autoplay) return;
    if (group.matches(':focus-within')) this.pause();
    this.hovering = group.matches(':hover') && !!group.ownerDocument.defaultView?.matchMedia('(hover: hover)').matches;
    group.addEventListener('pointerenter', event => {
      this.hovering = event.pointerType === 'mouse';
      this.schedule();
    }, options);
    group.addEventListener('pointerleave', () => { this.hovering = false; this.schedule(); }, options);
    group.addEventListener('focusin', () => this.pause(), options);
    this.host.ownerDocument.addEventListener('visibilitychange', this.schedule, options);
    this.motion?.addEventListener('change', () => {
      if (group.matches(':focus-within')) this.pause();
      this.schedule();
      this.host.requestUpdate();
    }, options);
    // Only advance a banner while it is actually visible to the visitor.
    this.visibility = new IntersectionObserver(([entry]) => {
      if (this.group !== group) return;
      this.inView = entry.isIntersecting;
      this.schedule();
    });
    this.visibility.observe(group);
  }

  private release() {
    clearTimeout(this.timer);
    this.events?.abort();
    this.visibility?.disconnect();
    this.group = undefined;
    this.inView = false;
    this.hovering = false;
    this.suppressClick = false;
    this.touch = undefined;
    this.rotationAtPointerDown = undefined;
  }

  private schedule = () => {
    clearTimeout(this.timer);
    if (this.shouldRotate()) {
      this.timer = setTimeout(() => {
        if (this.shouldRotate()) this.select((this.index + 1) % this.count);
      }, 7000);
    }
  };

  private shouldRotate() {
    return this.group && this.inView && this.canRotate && !this.paused &&
      !this.hovering && !this.host.ownerDocument.hidden;
  }

  private pause() {
    if (!this.canRotate || this.paused) return;
    this.paused = true;
    clearTimeout(this.timer);
    this.host.requestUpdate();
  }

  toggleRotation = (event: MouseEvent) => {
    if (!this.canRotate) return;
    // Focusing the rotation button during a pointer click may already have paused it.
    const wasPaused = event.detail > 0 ? this.rotationAtPointerDown ?? this.paused : this.paused;
    this.rotationAtPointerDown = undefined;
    this.paused = !wasPaused;
    this.schedule();
    this.host.requestUpdate();
  };

  private select(index: number) {
    this.index = index;
    this.host.requestUpdate();
  }

  move(step: number) {
    this.goTo(this.index + step);
  }

  goTo(index: number) {
    if (!Number.isInteger(index) || index < 0 || index >= this.count || index === this.index) return;
    this.pause();
    if (this.group?.querySelector('[data-hero-viewport]:focus-within')) {
      this.group.focus({ preventScroll: true });
    }
    this.select(index);
  }

  private keydown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const rtl = getComputedStyle(this.group!).direction === 'rtl';
    switch (event.key) {
      case 'ArrowLeft': this.move(rtl ? 1 : -1); break;
      case 'ArrowRight': this.move(rtl ? -1 : 1); break;
      case 'Home': this.goTo(0); break;
      case 'End': this.goTo(this.count - 1); break;
      default: return;
    }
    event.preventDefault();
  };

  private pointerdown = (event: PointerEvent) => {
    const target = event.target as Element;
    this.suppressClick = false;
    this.rotationAtPointerDown = target.closest('[data-hero-rotation]') ? this.paused : undefined;
    this.touch = undefined;
    if (event.isPrimary && event.pointerType !== 'mouse' && target.closest('[data-hero-viewport]')) {
      this.touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
      this.pause();
    }
  };

  private pointerup = (event: PointerEvent) => {
    const start = this.touch;
    this.touch = undefined;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 40 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    this.suppressClick = true;
    const rtl = getComputedStyle(this.group!).direction === 'rtl';
    this.move((dx < 0) !== rtl ? 1 : -1);
  };
}
