/* Offline shell service worker (Phase 3, iPad Home Screen use).
 *
 * Generated at build time by the `offlineShellServiceWorker` plugin in vite.config.ts:
 * the SW_VERSION and PRECACHE_URLS placeholders are replaced with the build id and the exact list of
 * emitted files, so every Cloudflare Pages deploy ships a new sw.js and a fresh cache.
 *
 * Strategy (cache-safe with Pages deploys):
 * - Page navigations: network first (so a new deploy is picked up on next open), falling back
 *   to the cached app shell when offline or the network stalls.
 * - /assets/* (content-hashed JS/CSS/fonts): cache first; hashes change on every deploy.
 * - Other same-origin GETs (icons, manifest): cached copy if present, refreshed in background.
 * Speech recognition is a browser-vendor service and never works offline; typing does.
 */
const VERSION = __SW_VERSION__;
const CACHE = `dhb-shell-${VERSION}`;
const PRECACHE_URLS = __PRECACHE_URLS__;
const NAV_TIMEOUT_MS = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('dhb-shell-') && k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

function networkWithTimeout(request, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    fetch(request).then(
      (res) => {
        clearTimeout(timer);
        resolve(res);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

async function handleNavigation(request) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await networkWithTimeout(request, NAV_TIMEOUT_MS);
    if (fresh && fresh.ok) {
      cache.put('/', fresh.clone());
    }
    return fresh;
  } catch {
    const cached =
      (await cache.match('/', { ignoreVary: true })) || (await cache.match(request, { ignoreVary: true }));
    if (cached) return cached;
    return new Response('Offline and the app is not cached yet. Connect once and reload.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

async function handleAsset(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreVary: true, ignoreSearch: true });
  if (cached) return cached;
  const res = await fetch(request);
  if (res && res.ok) cache.put(request, res.clone());
  return res;
}

async function handleOther(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreVary: true, ignoreSearch: true });
  const network = fetch(request)
    .then((res) => {
      if (res && res.ok) cache.put(request, res.clone());
      return res;
    })
    .catch(() => undefined);
  return cached || (await network) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(handleAsset(request));
  } else if (url.pathname !== '/sw.js') {
    event.respondWith(handleOther(request));
  }
});
