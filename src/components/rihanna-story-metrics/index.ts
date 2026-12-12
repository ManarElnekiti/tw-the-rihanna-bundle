/// <reference types="vite/client" />
import { html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { contentSectionStyles } from '../../shared/content-section-styles';
import { RihannaSection } from '../../shared/section';
import { enabled } from '../../shared/settings';
import { metricValue } from './count-up';
import { readStoryMetrics, type StoryMetricsSettings } from './settings';
import { storyMetricsStyles } from './styles';

const sectionLabel = { ar: 'حكايتنا في أرقام', en: 'Our Story in Numbers' };

export default class StoryMetrics extends RihannaSection<StoryMetricsSettings> {
  static styles = [RihannaSection.styles, contentSectionStyles, storyMetricsStyles];

  protected render() {
    let config = this.config;
    const lang = this.language;
    // The local editor flattens a blank translation to the other language before rendering.
    if (import.meta.env.DEV && typeof config?.title === 'string' && config.title &&
        this.ownerDocument.documentElement.hasAttribute('data-rihanna-language-preview')) {
      try {
        const saved = JSON.parse(localStorage.getItem('form-builder::data_rihanna-story-metrics') || 'null')?.title;
        if (saved?.[lang === 'ar' ? 'en' : 'ar'] === config.title) config = { ...config, title: saved };
      } catch { /* Keep the supplied title if editor storage is unavailable. */ }
    }
    const { layout, eyebrow, title, description, image, metrics } =
      readStoryMetrics(config, lang, this.ownerDocument.baseURI, this.failedImages);
    const metricsOnly = layout === 'metrics';
    const action = metricsOnly ? undefined : this.primaryLink;
    const hasCopy = !!(eyebrow || title || description || action);
    if (!metrics.length && (metricsOnly || (!image && !hasCopy))) return nothing;

    const animate = enabled(config?.count_up ?? false);
    return this.frame(html`<div class="story-metrics" data-layout=${layout}
      ?data-centered=${metricsOnly && enabled(config?.center_header ?? false)}
      ?data-mobile-centered=${!metricsOnly && enabled(config?.center_mobile ?? false)}>
      ${hasCopy ? html`<div class="copy">
        ${eyebrow ? html`<p class="eyebrow">${eyebrow}</p>` : nothing}
        ${title ? html`<h2>${title}</h2>` : nothing}
        ${description ? html`<p class="description">${description}</p>` : nothing}
        ${action ? this.renderAction(action) : nothing}
      </div>` : nothing}
      ${image ? html`<figure class="media">
        ${keyed(image.src, html`<img src=${image.src} alt=${image.alt} width="960" height="720"
          loading="lazy" decoding="async" @error=${this.handleImageError}>`)}
      </figure>` : nothing}
      ${metrics.length ? html`<dl class="metrics" data-count=${metrics.length}>
        ${metrics.map(({ label, value, suffix }) => html`<div class="metric">
          <dt>${label}</dt>
          <dd><span class="sr-only">${value}</span><bdi aria-hidden="true">${metricValue(value, animate, lang)}</bdi>${suffix
            ? html` <bdi class="suffix">${suffix}</bdi>` : nothing}</dd>
        </div>`)}
      </dl>` : nothing}
    </div>`, title || sectionLabel[lang], { fullWidth: true });
  }
}
