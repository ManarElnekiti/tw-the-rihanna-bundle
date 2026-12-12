import { actionUrl, optionalText, type Language, type Store, type Translation } from '../../shared/settings';

type Slot = 1 | 2 | 3;
export type LinkSettings = {
  links_count?: number | string;
} & Partial<Record<`link_${Slot}_label`, Translation> & Record<`link_${Slot}_url`, string>>;

export function importantLinks(config: LinkSettings | undefined, lang: Language, base: string) {
  const count = Number(config?.links_count);
  const links: { label: string; href: string }[] = [];
  for (const slot of [1, 2, 3] as const) {
    if (!Number.isInteger(count) || slot > count) break;
    const label = optionalText(config?.[`link_${slot}_label`], lang, 'rihanna-page-end', `link_${slot}_label`);
    const href = actionUrl(config?.[`link_${slot}_url`], base);
    if (label && href) links.push({ label, href });
  }
  return links;
}

function phoneNumber(input?: string) {
  if (typeof input !== 'string') return '';
  const number = input.trim()
    .replace(/[٠-٩۰-۹]/g, digit => {
      const zero = digit >= '۰' ? '۰' : '٠';
      return String(digit.charCodeAt(0) - zero.charCodeAt(0));
    })
    .replace(/[\s().-]/g, '').replace(/^00/, '+');
  return /^\+?\d{6,15}$/.test(number) ? number : '';
}

// The contact and campaign CTA may use different WhatsApp URLs for the same recipient.
function whatsappHref(input?: string) {
  if (typeof input !== 'string') return '';
  let phone = input.trim();
  if (/^https?:\/\//i.test(phone)) {
    let url: URL;
    try { url = new URL(phone); } catch { return ''; }
    if (url.hostname === 'wa.me') {
      const shortLink = /^\/message\/([a-zA-Z0-9]+)\/?$/.exec(url.pathname);
      if (shortLink) return 'https://wa.me/message/' + shortLink[1];
      phone = url.pathname.replace(/^\/|\/$/g, '');
    } else if (['api.whatsapp.com', 'web.whatsapp.com'].includes(url.hostname) && /^\/send\/?$/.test(url.pathname)) {
      phone = url.searchParams.get('phone') || '';
    } else return '';
  }
  const digits = phoneNumber(phone).replace(/^\+/, '');
  return /^[1-9]\d{6,14}$/.test(digits) ? 'https://wa.me/' + digits : '';
}

export function contactLink(channel: string | undefined, store?: Store, primaryHref?: string) {
  const info = store?.contacts;
  if (channel === 'whatsapp') {
    const href = whatsappHref(info?.whatsapp) || whatsappHref(store?.social?.whatsapp);
    if (href && href !== whatsappHref(primaryHref)) return { channel, href } as const;
  }
  if (channel === 'phone') {
    const number = phoneNumber(info?.phone) || phoneNumber(info?.mobile);
    if (number) return { channel, href: 'tel:' + number } as const;
  }
  if (channel === 'email') {
    const mail = typeof info?.email === 'string' ? info.email.trim() : '';
    if (mail && /^[^\s@?#%:,<>;]+@[^\s@?#%:,<>;]+\.[^\s@?#%:,<>;]+$/.test(mail)) {
      return { channel, href: 'mailto:' + mail } as const;
    }
  }
}
