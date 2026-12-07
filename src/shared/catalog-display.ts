import { css, html } from 'lit';
import { splitRiyalPrice } from './catalog-product';
import type { Language } from './settings';

export function reviewCount(count: number, lang: Language) {
  const number = count.toLocaleString(lang);
  if (lang === 'en') return number + (count === 1 ? ' review' : ' reviews');
  if (count === 1) return 'تقييم واحد';
  if (count === 2) return 'تقييمان';
  const plural = new Intl.PluralRules('ar').select(count);
  return number + (plural === 'few' ? ' تقييمات' : plural === 'many' ? ' تقييمًا' : ' تقييم');
}

export function renderCatalogPrice(text: string, lang: Language) {
  const riyal = splitRiyalPrice(text);
  if (!riyal) return text;
  // Official Saudi Central Bank symbol, independent of the host theme's icon font.
  // https://www.sama.gov.sa/ar-sa/Currency/Documents/Saudi_Riyal_Symbol-2.svg
  return html`${riyal.prefix}<bdi class="sar-amount" dir="ltr"><svg class="sar-symbol" role="img"
    aria-label=${lang === 'ar' ? 'ريال سعودي' : 'Saudi riyal'} viewBox="0 0 1124.14 1256.39"
    width=".76em" height=".85em" fill="currentColor">
    <path d="M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z"/>
    <path d="M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z"/>
  </svg> <span class="amount-number">${riyal.number}</span></bdi>`;
}

export const catalogDisplayStyles = css`
  .sar-amount { white-space: nowrap; }
  .sar-amount .amount-number { white-space: normal; }
  .sar-symbol { vertical-align: -.09em; }
`;
