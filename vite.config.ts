import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function getBuildSha(): string {
  const cfSha = process.env.CF_PAGES_COMMIT_SHA?.trim();
  if (cfSha) return cfSha.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
  } catch {
    return 'local';
  }
}

function getBuildInfo(sha: string): string {
  const now = new Date();
  const time = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'America/Chicago',
  });
  return `${sha} · ${time} CT`;
}

/** Public-folder files the offline shell needs (not part of the Rollup bundle). */
const PUBLIC_SHELL_FILES = [
  '/',
  '/manifest.webmanifest',
  '/icon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
];

/**
 * Emits dist/sw.js from src/pwa/sw-template.js with the exact list of built files to precache
 * and a per-build cache version, so each Cloudflare Pages deploy replaces the offline cache.
 */
function offlineShellServiceWorker(version: string): Plugin {
  return {
    name: 'dhb-offline-shell-sw',
    apply: 'build',
    generateBundle(_options, bundle) {
      const built = Object.keys(bundle)
        .filter((f) => f.startsWith('assets/') && !f.endsWith('.map'))
        .map((f) => `/${f}`);
      const template = readFileSync(new URL('./src/pwa/sw-template.js', import.meta.url), 'utf8');
      const source = template
        .replace('= __SW_VERSION__;', `= ${JSON.stringify(version)};`)
        .replace('= __PRECACHE_URLS__;', `= ${JSON.stringify([...PUBLIC_SHELL_FILES, ...built].sort(), null, 2)};`);
      if (source.includes('__SW_VERSION__') || source.includes('__PRECACHE_URLS__')) {
        this.error('sw-template.js placeholders were not all replaced');
      }
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

const buildSha = getBuildSha();

export default defineConfig({
  plugins: [react(), tailwindcss(), offlineShellServiceWorker(`${buildSha}-${Date.now()}`)],
  define: {
    __BUILD_INFO__: JSON.stringify(getBuildInfo(buildSha)),
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
