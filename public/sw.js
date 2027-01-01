/* Rubys.pk service worker — offline fallback and static asset caching.
 * Dynamic pages (cart, checkout, account, orders, admin) are never cached,
 * so checkout, login and order data always come fresh from the network.
 */
const CACHE = 'rubys-pk-v2';
const OFFLINE_URL = '/offline.html';
const PRECACHE = [
  OFFLINE_URL,
  '/favicon.ico',
  '/favicon-16x16.png',
  '/favicon-32x32.png',
  '/favicon-32.png',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
];

// Paths whose responses must never be stored in the cache.
const NO_CACHE_PREFIXES = [
  '/api/',
  '/admin',
  '/cart',
  '/checkout',
  '/account',
  '/order-confirmation',
  '/track-order',
  '/wishlist',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (NO_CACHE_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return;

  const hasQuery = url.search.length > 1;

  // Pages: network only. Public pages may be stored for offline reading;
  // filtered, search and dynamic pages are never cached.
  if (request.mode === 'navigate') {
    const cacheable = !hasQuery && /^\/($|shop|sale|blog($|\/)|[a-z0-9-]+($|\/[a-z0-9-]+$)|product\/[a-z0-9-]+$)/.test(url.pathname);
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && cacheable) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          if (cacheable) {
            const cached = await caches.match(request);
            if (cached) return cached;
          }
          const offline = await caches.match(OFFLINE_URL);
          return offline || Response.error();
        })
    );
    return;
  }

  // Static assets: cache first, then network.
  const isStatic =
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/images/') ||
    /\.(?:png|jpg|jpeg|webp|avif|svg|ico|woff2?)$/i.test(url.pathname);

  if (isStatic) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
  }
});
