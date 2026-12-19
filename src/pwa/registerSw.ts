/**
 * Registers the build-generated offline shell service worker (dist/sw.js) in production only.
 * Dev server (`npm run dev`) never registers it, so local development is never served stale.
 */
export function registerOfflineShell(): void {
  if (!import.meta.env.PROD) return;
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Offline caching is a convenience; the app works fully online without it.
    });
  });
}
