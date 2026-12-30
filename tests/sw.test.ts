import { describe, expect, it } from 'vitest';
import pkg from '../package.json';
import { GAME_CACHE_PREFIX } from '../src/pwa/offline';
import { buildServiceWorker } from '../src/pwa/swSource';

interface FakeResponse {
  ok: boolean;
  body: string;
  clone(): FakeResponse;
}

interface FakeRequest {
  method: string;
  url: string;
  mode: string;
}

interface SwEvent {
  request?: FakeRequest;
  waitUntil?: (promise: Promise<unknown>) => void;
  respondWith?: (promise: Promise<unknown>) => void;
}

type Listener = (event: SwEvent) => void;

function fakeResponse(body: string): FakeResponse {
  return { ok: true, body, clone: () => fakeResponse(body) };
}

function runWorker(sw: string, online: boolean) {
  const scope = 'https://example.test/app/';
  const stores = new Map<string, Map<string, FakeResponse>>();
  const absolute = (input: string | FakeRequest): string =>
    new URL(typeof input === 'string' ? input : input.url, scope).href;
  const cacheFor = (name: string) => {
    let store = stores.get(name);
    if (!store) {
      store = new Map();
      stores.set(name, store);
    }
    const current = store;
    return {
      async addAll(entries: string[]): Promise<void> {
        for (const entry of entries) current.set(absolute(entry), fakeResponse(`cached:${entry}`));
      },
      async match(input: string | FakeRequest): Promise<FakeResponse | undefined> {
        return current.get(absolute(input));
      },
      async put(input: string | FakeRequest, response: FakeResponse): Promise<void> {
        current.set(absolute(input), response);
      },
    };
  };
  const caches = {
    async open(name: string) {
      return cacheFor(name);
    },
    async keys(): Promise<string[]> {
      return [...stores.keys()];
    },
    async delete(name: string): Promise<boolean> {
      return stores.delete(name);
    },
    async match(input: string | FakeRequest): Promise<FakeResponse | undefined> {
      const key = absolute(input);
      for (const store of stores.values()) {
        const hit = store.get(key);
        if (hit) return hit;
      }
      return undefined;
    },
  };
  const listeners = new Map<string, Listener>();
  const self = {
    location: { origin: 'https://example.test', href: `${scope}sw.js` },
    registration: { scope },
    addEventListener(type: string, listener: Listener) {
      listeners.set(type, listener);
    },
    skipWaiting: async () => undefined,
    clients: { claim: async () => undefined },
  };
  const fetchMock = async (req: FakeRequest): Promise<FakeResponse> => {
    if (!online) throw new Error('offline');
    return fakeResponse(`network:${req.url}`);
  };
  const run = new Function('self', 'caches', 'fetch', sw) as (
    selfArg: typeof self,
    cachesArg: typeof caches,
    fetchArg: typeof fetchMock,
  ) => void;
  run(self, caches, fetchMock);
  return { listeners, stores };
}

async function dispatchWait(listener: Listener | undefined, event: SwEvent = {}): Promise<void> {
  if (!listener) throw new Error('service worker listener missing');
  let pending: Promise<unknown> | undefined;
  listener({
    ...event,
    waitUntil(promise) {
      pending = promise;
    },
  });
  await (pending as Promise<unknown>);
}

async function dispatchFetch(listener: Listener | undefined, request: FakeRequest): Promise<FakeResponse> {
  if (!listener) throw new Error('service worker fetch listener missing');
  let pending: Promise<unknown> | undefined;
  listener({
    request,
    respondWith(promise) {
      pending = promise;
    },
  });
  return (await (pending as Promise<unknown>)) as FakeResponse;
}

describe('Service worker generator', () => {
  const precache = ['./', './index.html', './assets/index-abc123.js', './assets/index-abc123.css', './manifest.webmanifest', './favicon.png', './apple-touch-icon.png'];
  const sw = buildServiceWorker(`v${pkg.version}`, precache);

  it('embeds the app version and every precache entry', () => {
    expect(sw).toContain(`const VERSION = "v${pkg.version}"`);
    for (const entry of precache) expect(sw).toContain(JSON.stringify(entry));
    expect(sw).toContain(`const CACHE_PREFIX = ${JSON.stringify(GAME_CACHE_PREFIX)};`);
    expect(sw).toContain('const CACHE = CACHE_PREFIX + VERSION;');
  });

  it('precaches on install, cleans old game caches and takes control', () => {
    expect(sw).toContain("addEventListener('install'");
    expect(sw).toContain('cache.addAll(PRECACHE)');
    expect(sw).toContain('self.skipWaiting()');
    expect(sw).toContain("addEventListener('activate'");
    expect(sw).toContain('k.startsWith(CACHE_PREFIX) && k !== CACHE');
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

  it('deletes only old caches of this game when activating', async () => {
    const { listeners, stores } = runWorker(sw, true);
    stores.set('ether-keepers-v0.0.1', new Map());
    stores.set('neighbour-app-cache', new Map());
    await dispatchWait(listeners.get('install'));
    await dispatchWait(listeners.get('activate'));
    expect([...stores.keys()].sort()).toEqual([`${GAME_CACHE_PREFIX}v${pkg.version}`, 'neighbour-app-cache'].sort());
  });

  it('opens the cached shell and assets on an offline relaunch', async () => {
    const { listeners } = runWorker(sw, false);
    await dispatchWait(listeners.get('install'));
    await dispatchWait(listeners.get('activate'));
    const fetchListener = listeners.get('fetch');
    const shell = await dispatchFetch(fetchListener, {
      method: 'GET',
      url: 'https://example.test/app/',
      mode: 'navigate',
    });
    expect(shell.body).toBe('cached:./');
    const asset = await dispatchFetch(fetchListener, {
      method: 'GET',
      url: 'https://example.test/app/assets/index-abc123.js',
      mode: 'cors',
    });
    expect(asset.body).toBe('cached:./assets/index-abc123.js');
  });

  it('is valid standalone JavaScript', () => {
    // eslint-disable-next-line no-new-func
    expect(() => new Function(sw)).not.toThrow();
  });
});

