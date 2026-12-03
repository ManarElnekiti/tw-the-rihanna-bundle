import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';

test('unrelated host updates keep the pending slide advance, while hiding or removing the banner cancels it', async t => {
  const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false, hmr: false, watch: null } });
  t.after(() => server.close());
  const { HeroCarousel } = await server.ssrLoadModule('/src/components/rihanna-hero-banner/carousel.ts');
  const group = Object.assign(new EventTarget(), { matches: () => false });
  const doc = Object.assign(new EventTarget(), { hidden: false });
  const host = { isConnected: true, ownerDocument: doc, renderRoot: { querySelector: () => group },
    addController() {}, requestUpdate() {} };
  const originalObserver = globalThis.IntersectionObserver;
  globalThis.IntersectionObserver = class {
    constructor(callback) { this.callback = callback; }
    observe() { this.callback([{ isIntersecting: true }]); }
    disconnect() {}
  };
  t.after(() => { globalThis.IntersectionObserver = originalObserver; });

  const pending = new Set();
  t.mock.method(globalThis, 'setTimeout', (callback, delay) => {
    const task = { callback, delay };
    pending.add(task);
    return task;
  });
  t.mock.method(globalThis, 'clearTimeout', task => pending.delete(task));
  const carousel = new HeroCarousel(host);
  carousel.hostConnected();
  carousel.configure(3, true);
  carousel.hostUpdated();
  const [first] = pending;
  assert.equal(first.delay, 7000);
  carousel.hostUpdated();
  assert.deepEqual([...pending], [first]);

  pending.delete(first);
  first.callback();
  assert.equal(carousel.configure(3, true), 1);
  carousel.hostUpdated();
  assert.equal(pending.size, 1);
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(pending.size, 0);
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(pending.size, 1);
  carousel.hostDisconnected();
  assert.equal(pending.size, 0);
});
