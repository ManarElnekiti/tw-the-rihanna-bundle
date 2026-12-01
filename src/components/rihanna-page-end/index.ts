import { html, nothing } from 'lit';
import { RihannaSection } from '../../shared/section';
import { translated, type ActionSettings, type Translation } from '../../shared/settings';

interface EndSettings extends ActionSettings {
  message?: Translation;
}

export default class PageEnd extends RihannaSection<EndSettings> {
  protected render() {
    const ar = this.language === 'ar';
    const message = translated(this.config?.message ?? { ar: 'شكرًا لزيارتكم', en: 'Thank you for visiting' }, this.language);
    const action = this.action;
    if (!message && action === nothing) return nothing;
    return this.frame(html`
      ${message ? html`<p>${message}</p>` : nothing}
      ${action !== nothing ? html`<div class="actions">${action}</div>` : nothing}
    `, ar ? 'نهاية الصفحة' : 'Closing message');
  }
}
