import { describe, expect, it, beforeEach } from 'vitest';
import {
  DEFAULT_THEME,
  KID_THEMES,
  isThemeId,
  loadTheme,
  saveTheme,
} from '../src/lib/themes.ts';

describe('kid themes', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'window', {
      value: {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => store.set(k, v),
          removeItem: (k: string) => store.delete(k),
          clear: () => store.clear(),
        },
      },
      configurable: true,
    });
  });

  it('provides 4 distinct themes including the default', () => {
    expect(KID_THEMES).toHaveLength(4);
    expect(KID_THEMES.some((t) => t.id === DEFAULT_THEME)).toBe(true);
    expect(new Set(KID_THEMES.map((t) => t.id)).size).toBe(4);
  });

  it('validates theme IDs safely', () => {
    expect(isThemeId('ocean')).toBe(true);
    expect(isThemeId('space')).toBe(true);
    expect(isThemeId('dino')).toBe(true);
    expect(isThemeId('sunshine')).toBe(true);
    expect(isThemeId('invalid')).toBe(false);
    expect(isThemeId(null)).toBe(false);
  });

  it('falls back to default theme when unset or invalid', () => {
    expect(loadTheme()).toBe(DEFAULT_THEME);
    window.localStorage.setItem('dhb:v1:theme', 'nope');
    expect(loadTheme()).toBe(DEFAULT_THEME);
  });

  it('saves and loads a chosen theme', () => {
    saveTheme('space');
    expect(loadTheme()).toBe('space');
    saveTheme('dino');
    expect(loadTheme()).toBe('dino');
  });
});
