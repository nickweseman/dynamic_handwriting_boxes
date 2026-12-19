import { execSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function getBuildInfo(): string {
  const cfSha = process.env.CF_PAGES_COMMIT_SHA?.trim();
  let sha = cfSha ? cfSha.slice(0, 7) : 'local';
  if (!cfSha) {
    try {
      sha = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
    } catch {
      // ignore when git is unavailable
    }
  }
  const now = new Date();
  const time = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'America/Chicago',
  });
  return `${sha} · ${time} CT`;
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    __BUILD_INFO__: JSON.stringify(getBuildInfo()),
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
