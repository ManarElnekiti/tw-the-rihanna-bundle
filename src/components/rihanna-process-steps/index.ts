import { html, nothing } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { contentSectionStyles } from '../../shared/content-section-styles';
import { RihannaSection } from '../../shared/section';
import { readProcessSteps, type ProcessStepsSettings } from './settings';
import { processStepsStyles } from './styles';

const sectionLabel = { ar: 'كيف يتم الطلب؟', en: 'How to Order' };
const numbers = { ar: new Intl.NumberFormat('ar-u-nu-arab'), en: new Intl.NumberFormat('en') };

export default class ProcessSteps extends RihannaSection<ProcessStepsSettings> {
  static styles = [RihannaSection.styles, contentSectionStyles, processStepsStyles];

  protected render() {
    const lang = this.language;
    const { steps, title, description, image } = readProcessSteps(this.config, lang, this.ownerDocument.baseURI, this.failedImages);
    if (!steps.length) return nothing;

    const action = this.primaryLink;
    return this.frame(html`<div class="composition" data-layout=${image ? 'image' : 'sequence'}>
      ${title || description || action ? html`<header class="section-header">
        ${title ? html`<h2>${title}</h2>` : nothing}
        ${description ? html`<p>${description}</p>` : nothing}
        ${action ? this.renderAction(action) : nothing}
      </header>` : nothing}
      ${image ? html`<div class="media">
        ${keyed(image.src, html`<img src=${image.src} alt=${image.alt} width="960" height="1200"
          loading="lazy" decoding="async" @error=${this.handleImageError}>`)}
      </div>` : nothing}
      <ol class="steps" role="list">
        ${steps.map((step, index) => html`<li class="step">
          <span class="step-number" aria-hidden="true">${numbers[lang].format(index + 1)}</span>
          <div class="step-copy"><h3 class="step-title">${step.title}</h3>
            ${step.description ? html`<p class="step-description">${step.description}</p>` : nothing}
          </div>
        </li>`)}
      </ol>
    </div>`, title || sectionLabel[lang], { fullWidth: true });
  }
}
