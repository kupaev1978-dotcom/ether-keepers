import { afterEach, describe, expect, it, vi } from 'vitest';
import { isOfflineReady, registerOfflineWorker } from '../src/pwa/offline';

afterEach(() => {
  vi.unstubAllGlobals();
});

const REQUIRED_URLS = [
  'https://example.test/app/',
  'https://example.test/app/index.html',
  'https://example.test/app/assets/index-abc123.js',
  'https://example.test/app/assets/index-abc123.css',
  'https://example.test/app/manifest.webmanifest',
];

function stubPage(options: {
  active?: boolean;
  state?: string;
  caches?: Record<string, string[]>;
}): void {
  const stores = new Map<string, Set<string>>();
  for (const [name, urls] of Object.entries(options.caches ?? {})) stores.set(name, new Set(urls));
  vi.stubGlobal('navigator', {
    serviceWorker: {
      getRegistration: async () =>
        options.active === false
          ? null
          : { active: { state: options.state ?? 'activated' } },
      register: async () => ({}) as unknown as ServiceWorkerRegistration,
    },
  });
  vi.stubGlobal('caches', {
    keys: async () => [...stores.keys()],
    open: async (name: string) => ({
      match: async (url: string) => {
        const set = stores.get(name);
        return set?.has(url) ? { ok: true } : undefined;
      },
    }),
  });
  const links = [
    { attr: 'src', value: './assets/index-abc123.js' },
    { attr: 'href', value: './assets/index-abc123.css' },
    { attr: 'href', value: './manifest.webmanifest' },
  ];
  vi.stubGlobal('document', {
    baseURI: 'https://example.test/app/index.html',
    querySelectorAll: () => links.map((link) => ({ getAttribute: (name: string) => (name === link.attr ? link.value : null) })),
  });
}

describe('Offline readiness', () => {
  it('registers sw.js relative to the app base without waiting for load', async () => {
    const register = vi.fn(
      async (_url: URL, _options?: RegistrationOptions): Promise<ServiceWorkerRegistration> =>
        ({}) as unknown as ServiceWorkerRegistration,
    );
    vi.stubGlobal('navigator', { serviceWorker: { register } });
    vi.stubGlobal('window', { location: { href: 'https://example.test/app/index.html' } });
    expect(await registerOfflineWorker(true)).not.toBeNull();
    expect(await registerOfflineWorker(false)).toBeNull();
    expect(register).toHaveBeenCalledTimes(1);
    const [url, options] = register.mock.calls[0] as [URL, RegistrationOptions];
    expect(url.href).toBe('https://example.test/app/sw.js');
    expect(options).toEqual({ scope: '/app/' });
  });

  it('keeps registration failures quiet', async () => {
    vi.stubGlobal('navigator', {
      serviceWorker: {
        register: async () => {
          throw new Error('no service worker');
        },
      },
    });
    vi.stubGlobal('window', { location: { href: 'https://example.test/app/' } });
    expect(await registerOfflineWorker(true)).toBeNull();
  });

  it('requires an active service worker before reporting readiness', async () => {
    stubPage({ active: false, caches: { 'ether-keepers-v0.19.0': REQUIRED_URLS } });
    expect(await isOfflineReady()).toBe(false);
    stubPage({ state: 'installing', caches: { 'ether-keepers-v0.19.0': REQUIRED_URLS } });
    expect(await isOfflineReady()).toBe(false);
  });

  it('checks every shell file in a game cache, not just a cache name', async () => {
    stubPage({ active: true, caches: { 'ether-keepers-v0.19.0': REQUIRED_URLS.slice(0, -1) } });
    expect(await isOfflineReady()).toBe(false);
    stubPage({ active: true, caches: { 'neighbour-cache': REQUIRED_URLS } });
    expect(await isOfflineReady()).toBe(false);
    stubPage({ active: true, caches: { 'ether-keepers-v0.19.0': REQUIRED_URLS } });
    expect(await isOfflineReady()).toBe(true);
  });
});
