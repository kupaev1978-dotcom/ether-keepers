/** Клиентская часть офлайн-режима: регистрация service worker и проверка кеша. */

/** Префикс кешей Cache Storage, принадлежащих только этой игре. */
export const GAME_CACHE_PREFIX = 'ether-keepers-';

/**
 * Registers sw.js relative to the app base right away, without waiting for the
 * profile to load or for the window load event. Registration errors stay quiet:
 * the game still works online.
 */
export function registerOfflineWorker(enabled: boolean): Promise<ServiceWorkerRegistration | null> {
  if (!enabled || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return Promise.resolve(null);
  const base = new URL('./', window.location.href);
  return navigator.serviceWorker.register(new URL('sw.js', base), { scope: base.pathname }).catch(() => null);
}

/**
 * Reports offline readiness only after the active service worker is running
 * and a game cache really holds every same-origin file the current page needs.
 */
export async function isOfflineReady(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator) || typeof caches === 'undefined') return false;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration?.active || registration.active.state !== 'activated') return false;
    const required = requiredOfflineUrls();
    if (required.length === 0) return false;
    const names = (await caches.keys()).filter((name) => name.startsWith(GAME_CACHE_PREFIX));
    for (const name of names) {
      const cache = await caches.open(name);
      let complete = true;
      for (const url of required) {
        const hit = await cache.match(url);
        if (!hit || !hit.ok) {
          complete = false;
          break;
        }
      }
      if (complete) return true;
    }
  } catch {
    // Cache Storage may be unavailable in private mode.
  }
  return false;
}

function requiredOfflineUrls(): string[] {
  if (typeof document === 'undefined') return [];
  const base = document.baseURI;
  let origin = '';
  try {
    origin = new URL(base).origin;
  } catch {
    return [];
  }
  const urls = new Set<string>();
  const add = (raw: string | null): void => {
    if (!raw) return;
    try {
      const url = new URL(raw, base);
      if (url.origin !== origin) return;
      url.hash = '';
      urls.add(url.href);
    } catch {
      // Ignore malformed markup links.
    }
  };
  add('./');
  add('./index.html');
  for (const el of document.querySelectorAll<HTMLElement>('script[src], link[href]')) {
    add(el.getAttribute('src') ?? el.getAttribute('href'));
  }
  return [...urls];
}
