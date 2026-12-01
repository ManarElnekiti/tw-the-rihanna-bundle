import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

let server, importantLinks, contactLink;
before(async () => {
  server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, hmr: false, watch: null } });
  ({ importantLinks, contactLink } = await server.ssrLoadModule('/src/components/rihanna-page-end/links.ts'));
});
after(() => server?.close());

test('link count, locale, completeness and safe destinations survive saved settings', () => {
  const config = { links_count: '2', link_1_label: { ar: 'الشحن', en: 'Shipping' }, link_1_url: '/delivery',
    link_2_label: 'Returns', link_2_url: 'javascript:void(0)', link_3_label: 'Booking', link_3_url: '#book' };
  const base = 'https://example.com/en/';
  assert.deepEqual(importantLinks(config, 'ar', base), [{ label: 'الشحن', href: 'https://example.com/delivery' }]);
  assert.equal(importantLinks({ ...config, links_count: 0 }, 'en', base).length, 0);
  assert.equal(importantLinks({ ...config, links_count: 3, link_1_label: '' }, 'en', base)[0].label, 'Booking');
});

test('only configured support channels produce working destinations', () => {
  const store = { contacts: { phone: '', mobile: '00 966 (55) 123-4567', email: 'help@example.com' } };
  assert.equal(contactLink('phone', store).href, 'tel:+966551234567');
  assert.equal(contactLink('email', store).href, 'mailto:help@example.com');
  for (const channel of ['none', 'whatsapp', undefined]) assert.equal(contactLink(channel, store), undefined);
  for (const email of ['broken', 'x@example.com?bcc=y@example.com', 123]) {
    assert.equal(contactLink('email', { contacts: { email } }), undefined);
  }
});

test('WhatsApp accepts a configured recipient or business link and suppresses a duplicate CTA', () => {
  const number = '966551234567', canonical = 'https://wa.me/' + number;
  const api = 'https://api.whatsapp.com/send?phone=' + number + '&text=Hello';
  for (const whatsapp of [canonical, api, '+' + number]) {
    const store = { contacts: { whatsapp } };
    assert.equal(contactLink('whatsapp', store).href, canonical);
    assert.equal(contactLink('whatsapp', store, api), undefined);
  }
  const short = 'https://wa.me/message/ABC123';
  assert.equal(contactLink('whatsapp', { social: { whatsapp: short } }).href, short);
  assert.equal(contactLink('whatsapp', { contacts: { whatsapp: canonical + '/more' } }), undefined);
  assert.equal(contactLink('whatsapp', { contacts: { whatsapp: 'https://wa.me.example.com/' + number } }), undefined);
});

test('phone and WhatsApp links recognize Arabic-Indic numerals used by merchants', () => {
  const store = { contacts: { mobile: '٠٠٩٦٦ (٥٥) ١٢٣-٤٥٦٧', whatsapp: '+۹۶۶ ۵۵ ۱۲۳۴۵۶۷' } };
  assert.equal(contactLink('phone', store).href, 'tel:+966551234567');
  assert.equal(contactLink('whatsapp', store).href, 'https://wa.me/966551234567');
  assert.equal(contactLink('whatsapp', store, 'https://wa.me/966551234567'), undefined);
});
