import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../src/engine/index.ts';
import { loadSheet, sanitizeSettings, saveSheet } from '../src/lib/storage.ts';

const KEY = 'dhb:v1:sheet';

function installMemoryStorage(): Map<string, string> {
  const store = new Map<string, string>();
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    },
  };
  return store;
}

describe('settings persistence (versioned, export-ready JSON shape)', () => {
  let store: Map<string, string>;
  beforeEach(() => {
    store = installMemoryStorage();
  });
  afterEach(() => {
    delete (globalThis as unknown as { window?: unknown }).window;
  });

  it('starts empty on fresh load (no pre-filled sentence)', () => {
    expect(loadSheet().text).toBe('');
  });

  it('round-trips text verbatim and every setting through plain JSON', () => {
    const sheet = loadSheet();
    const text = "  My dog, Spot, has 3 balls!\n\nI don't like it.  ";
    saveSheet({
      ...sheet,
      text,
      settings: { ...sheet.settings, xHeightIn: 0.5, orientation: 'landscape', rowModes: ['copy', 'boxes'] },
    });

    const raw = store.get(KEY)!;
    const parsed = JSON.parse(raw);
    expect(parsed.version).toBe(1);
    expect(parsed.sheet.text).toBe(text);
    expect(Object.keys(parsed.sheet.settings).sort()).toEqual(Object.keys(DEFAULT_SETTINGS).sort());

    const reloaded = loadSheet();
    expect(reloaded.text).toBe(text);
    expect(reloaded.settings.xHeightIn).toBe(0.5);
    expect(reloaded.settings.orientation).toBe('landscape');
    expect(reloaded.settings.rowModes).toEqual(['copy', 'boxes']);
  });

  it('falls back to defaults on corrupt or wrong-version payloads', () => {
    store.set(KEY, '{not json');
    expect(loadSheet().settings).toEqual(DEFAULT_SETTINGS);
    store.set(KEY, JSON.stringify({ version: 99, sheet: {} }));
    expect(loadSheet().settings).toEqual(DEFAULT_SETTINGS);
  });
});

describe('sanitizeSettings (import safety)', () => {
  it('clamps out-of-range numbers and drops unknown modes', () => {
    const s = sanitizeSettings({ xHeightIn: 5, marginIn: 0, rowModes: ['trace', 'bogus', 'copy', 'boxes', 'trace'] });
    expect(s.xHeightIn).toBe(0.7);
    expect(s.marginIn).toBe(0.4);
    expect(s.rowModes).toEqual(['trace', 'copy', 'boxes']);
  });

  it('returns defaults for non-object input', () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings('x')).toEqual(DEFAULT_SETTINGS);
  });
});
