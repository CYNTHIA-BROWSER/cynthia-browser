/*
 * Cynthia Browser service worker v6 — scope "/" but deliberately narrow:
 *  - cache-first for hashed/static assets (immutable)
 *  - stale-while-revalidate for the Library shell, manifest and icons
 *  - network-first for navigation to "/" with an offline fallback
 *  - NEVER caches or intercepts proxied pages (/p/, /text/, /read/), APIs,
 *    downloads, screenshots, summaries or search responses.
 */
const SHELL_CACHE = 'proxy-shell-v31';
const OFFLINE_CACHE = 'proxy-offline-v5';
const SHELL_URLS = [
  '/',
  '/library',
  '/tools',
  '/manifest.webmanifest?v=4',
  '/icon.svg',
  '/favicon.svg?v=4',
  '/favicon.ico?v=4',
  '/icons/icon-192.png?v=4',
  '/icons/icon-512.png?v=4',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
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
      const oldKeys = keys.filter((k) => k !== SHELL_CACHE && k !== OFFLINE_CACHE);
      await Promise.all(oldKeys.map((k) => caches.delete(k)));
      await self.clients.claim();
      // On an upgrade, force controlled pages onto the fresh build so no stale version survives.
      if (oldKeys.length) {
        const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const client of clients) {
          try {
            if (client.url && client.url.indexOf(self.location.origin) === 0) await client.navigate(client.url);
          } catch (e) {}
        }
      }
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

  // App shell pages: network-first so a new deploy never pairs an old cached
  // HTML shell with deleted hashed assets; fall back to cache when offline.
  if (p === '/' || p === '/index.html' || p === '/library' || p === '/tools') {
    const key = p === '/index.html' ? '/' : p;
    event.respondWith(
      (async () => {
        const cache = await caches.open(SHELL_CACHE);
        const fallback = async () =>
          (await cache.match(new Request(key))) || (await cache.match(req, { ignoreSearch: true }));
        try {
          const fresh = await fetch(req, { cache: 'no-store' });
          if (fresh && fresh.ok) {
            event.waitUntil(
              cache.put(new Request(key), fresh.clone()).catch(() => {})
            );
            return fresh;
          }
          const hit = await fallback();
          return hit || fresh;
        } catch (e) {
          const hit = await fallback();
          if (hit) return hit;
          return new Response('Offline and not cached yet.', {
            status: 503,
            headers: { 'content-type': 'text/plain; charset=utf-8' },
          });
        }
      })()
    );
    return;
  }

  // Manifest: stale-while-revalidate is fine here.
  if (p === '/manifest.webmanifest') {
    event.respondWith(staleWhileRevalidate(req));
    return;
  }
});
