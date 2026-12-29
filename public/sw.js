/*
 * Cynthia Browser service worker v6 — scope "/" but deliberately narrow:
 *  - cache-first for hashed/static assets (immutable)
 *  - stale-while-revalidate for the Library shell, manifest and icons
 *  - network-first for navigation to "/" with an offline fallback
 *  - NEVER caches or intercepts proxied pages (/p/, /text/, /read/), APIs,
 *    downloads, screenshots, summaries or search responses.
 */
const SHELL_CACHE = 'proxy-shell-v19';
const OFFLINE_CACHE = 'proxy-offline-v5';
const SHELL_URLS = [
  '/library',
  '/manifest.webmanifest?v=4',
  '/icon.svg',
  '/favicon.svg?v=4',
  '/favicon.ico?v=4',
  '/icons/icon-192.png?v=4',
  '/icons/icon-512.png?v=4',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      Promise.allSettled(SHELL_URLS.map((u) => cache.add(new Request(u, { cache: 'reload' }))))
    )
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== OFFLINE_CACHE && (k.startsWith('proxy-shell-') || k.startsWith('proxy-offline-')))
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

async function cacheFirst(req) {
  const cache = await caches.open(SHELL_CACHE);
  const hit = await cache.match(req, { ignoreSearch: false });
  if (hit) return hit;
  const fresh = await fetch(req);
  if (fresh && fresh.ok) cache.put(req, fresh.clone());
  return fresh;
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(SHELL_CACHE);
  const hit = await cache.match(req, { ignoreSearch: true });
  const refresh = fetch(req)
    .then((fresh) => {
      if (fresh && fresh.ok) cache.put(req, fresh.clone());
      return fresh;
    })
    .catch(() => null);
  if (hit) {
    return hit;
  }
  const fresh = await refresh;
  if (fresh) return fresh;
  return new Response('Offline and not cached yet.', {
    status: 503,
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const p = url.pathname;

  // Hashed/static assets: cache-first.
  if (p.startsWith('/assets/') || p === '/icon.svg' || p === '/favicon.svg' || p === '/favicon.ico' || p.startsWith('/icons/')) {
    event.respondWith(
      cacheFirst(req).catch(async () => {
        const cache = await caches.open(SHELL_CACHE);
        return (await cache.match(req, { ignoreSearch: true })) || new Response('', { status: 504 });
      })
    );
    return;
  }

  // Library shell + manifest: stale-while-revalidate.
  if (p === '/library' || p === '/manifest.webmanifest') {
    event.respondWith(staleWhileRevalidate(req));
    return;
  }

  // App entry navigation: network-first, offline fallback to cached library.
  if (req.mode === 'navigate' && (p === '/' || p === '/index.html')) {
    event.respondWith(
      (async () => {
        try {
          return await fetch(req);
        } catch (err) {
          const cache = await caches.open(SHELL_CACHE);
          const lib = await cache.match('/library');
          return (
            lib ||
            new Response('You are offline. Reconnect once to cache the Library for offline use.', {
              status: 503,
              headers: { 'content-type': 'text/plain; charset=utf-8' },
            })
          );
        }
      })()
    );
  }
});
