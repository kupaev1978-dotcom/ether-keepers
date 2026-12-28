import { describe, expect, it } from 'vitest';
import pkg from '../package.json';
import { buildServiceWorker } from '../src/pwa/swSource';

describe('Service worker generator', () => {
  const precache = ['./', './index.html', './assets/index-abc123.js', './assets/index-abc123.css', './manifest.webmanifest', './favicon.png', './apple-touch-icon.png'];
  const sw = buildServiceWorker(`v${pkg.version}`, precache);

  it('embeds the app version and every precache entry', () => {
    expect(sw).toContain(`const VERSION = "v${pkg.version}"`);
    for (const entry of precache) expect(sw).toContain(JSON.stringify(entry));
    expect(sw).toContain("'ether-keepers-' + VERSION");
  });

  it('precaches on install, cleans old caches and takes control', () => {
    expect(sw).toContain("addEventListener('install'");
    expect(sw).toContain('cache.addAll(PRECACHE)');
    expect(sw).toContain('self.skipWaiting()');
    expect(sw).toContain("addEventListener('activate'");
    expect(sw).toContain('caches.delete(k)');
    expect(sw).toContain('self.clients.claim()');
  });

  it('serves navigations network-first with an offline fallback to the cached shell', () => {
    expect(sw).toContain("req.mode === 'navigate'");
    expect(sw).toContain("caches.match('./index.html')");
  });

  it('serves static assets cache-first and stores new same-origin responses', () => {
    expect(sw).toContain("caches.match(req).then((hit) => {");
    expect(sw).toContain('if (hit) return hit;');
    expect(sw).toContain('cache.put(req, copy)');
    expect(sw).toContain("if (req.method !== 'GET') return;");
    expect(sw).toContain('if (url.origin !== self.location.origin) return;');
  });

  it('is valid standalone JavaScript', () => {
    // eslint-disable-next-line no-new-func
    expect(() => new Function(sw)).not.toThrow();
  });
});
