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

  private renderImage(image: { src: string; alt: string }, name: string, width: number, height: number) {
    return keyed(image.src, html`<img class=${name} src=${image.src} alt=${image.alt} width=${width} height=${height}
      loading="lazy" decoding="async" @error=${this.handleImageError}>`);
  }

  protected render() {
    const config = this.config;
    const lang = this.language;
    const { layout, eyebrow, title, description, image, secondaryImage, metrics } =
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
      ${image ? html`<figure class="media" ?data-paired=${!!secondaryImage}>
        ${this.renderImage(image, 'main-image', 960, 720)}
        ${secondaryImage ? this.renderImage(secondaryImage, 'secondary-image', 400, 400) : nothing}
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
