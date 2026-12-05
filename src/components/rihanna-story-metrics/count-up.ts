import { noChange } from 'lit';
import { AsyncDirective, directive } from 'lit/async-directive.js';
import type { ChildPart } from 'lit/directive.js';
import type { Language } from '../../shared/settings';

// Animate simple numbers only. Keep ranges, grouped figures and formatted claims verbatim.
export function numericMetric(raw: string) {
  const normalized = raw.trim().replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0)).replace('٫', '.');
  if (!/^-?\d+(?:\.\d{1,4})?$/.test(normalized)) return;
  const value = Number(normalized);
  if (value && Math.abs(value) <= 1e12) return { value, decimals: normalized.split('.')[1]?.length ?? 0 };
}

class MetricValue extends AsyncDirective {
  private value?: string;
  private lang?: Language;
  private animate?: boolean;
  private cancel?: () => void;

  render(value: string, _animate: boolean, _lang: Language) { return value; }

  update(part: ChildPart, [value, animate, lang]: [string, boolean, Language]) {
    if (value === this.value && animate === this.animate && lang === this.lang) return noChange;
    this.cancel?.();
    this.value = value;
    this.animate = animate;
    this.lang = lang;

    const target = part.parentNode;
    const view = target.ownerDocument?.defaultView;
    const number = animate && numericMetric(value);
    if (!this.isConnected || !number || !view?.IntersectionObserver || target.nodeType !== 1) return value;
    const motion = view.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches) return value;

    const format = new Intl.NumberFormat(lang, {
      useGrouping: false, minimumFractionDigits: number.decimals, maximumFractionDigits: number.decimals,
    });
    let frame = 0;
    const observer = new view.IntersectionObserver(entries => {
      if (this.cancel !== cancel || !entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      const start = view.performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / 1000);
        if (progress >= 1 || motion.matches || view.document.hidden) {
          this.setValue(value);
          cancel();
          return;
        }
        this.setValue(format.format(number.value * (1 - (1 - progress) ** 3)));
        frame = view.requestAnimationFrame(tick);
      };
      frame = view.requestAnimationFrame(tick);
    }, { threshold: .15 });
    const cancel = () => {
      observer.disconnect();
      view.cancelAnimationFrame(frame);
      this.cancel = undefined;
    };
    this.cancel = cancel;
    observer.observe(target as Element);
    return value;
  }

  protected disconnected() { this.cancel?.(); }
  protected reconnected() { this.setValue(this.value); }
}

export const metricValue = directive(MetricValue);
