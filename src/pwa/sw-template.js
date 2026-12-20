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
 * - Never cache an HTML page under an /assets/ URL: a CDN edge once served the page in place of
 *   the app's JS after a deploy (2026-12-20). Such a response is refetched with a cache-busting
 *   query and only a real asset is stored.
 * Speech recognition is a browser-vendor service and never works offline; typing does.
 */
const VERSION = __SW_VERSION__;
const CACHE = `dhb-shell-${VERSION}`;
const PRECACHE_URLS = __PRECACHE_URLS__;
const NAV_TIMEOUT_MS = 4000;

/** An /assets/ file (JS, CSS, font) must never come back as an HTML page. */
function isGoodResponse(url, res) {
  if (!res || !res.ok) return false;
  const path = new URL(url, self.location.origin).pathname;
  if (!path.startsWith('/assets/')) return true;
  return !(res.headers.get('Content-Type') || '').includes('text/html');
}

/** Fetch a same-origin file; if a cache hands back the wrong thing, retry past the CDN cache. */
async function fetchChecked(url) {
  const res = await fetch(new Request(url, { cache: 'reload' }));
  if (isGoodResponse(url, res)) return res;
  const busted = url + (url.includes('?') ? '&' : '?') + 'dhbretry=' + Date.now();
  const retry = await fetch(new Request(busted, { cache: 'reload' }));
  if (isGoodResponse(url, retry)) return retry;
  throw new Error('Bad response for ' + url);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        Promise.all(PRECACHE_URLS.map((url) => fetchChecked(url).then((res) => cache.put(url, res)))),
      )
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
  if (cached && isGoodResponse(request.url, cached)) return cached;
  const url = new URL(request.url);
  url.searchParams.delete('dhbretry');
  const plain = url.pathname + url.search;
  try {
    const res = await fetchChecked(plain);
    cache.put(plain, res.clone());
    return res;
  } catch {
    return fetch(request);
  }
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
