import { describe, expect, it, beforeEach } from 'vitest';
import {
  DEFAULT_THEME,
  FIXED_BUTTON_COLORS,
  KID_THEMES,
  THEME_STORAGE_KEY,
  isThemeId,
  loadTheme,
  migrateThemeId,
  saveTheme,
} from '../src/lib/themes.ts';

describe('kid worlds & theme migration', () => {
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

  it('provides 4 distinct worlds (Dino Dig, Space Mission, Ocean Dive, Builder Blocks) and removes Sunshine', () => {
    expect(KID_THEMES).toHaveLength(4);
    expect(KID_THEMES.map((t) => t.id)).toEqual(['dino', 'space', 'ocean', 'builder']);
    expect(KID_THEMES.some((t) => t.id === DEFAULT_THEME)).toBe(true);
    expect(isThemeId('sunshine')).toBe(false);
  });

  it('validates world IDs safely', () => {
    expect(isThemeId('dino')).toBe(true);
    expect(isThemeId('space')).toBe(true);
    expect(isThemeId('ocean')).toBe(true);
    expect(isThemeId('builder')).toBe(true);
    expect(isThemeId('sunshine')).toBe(false);
    expect(isThemeId('invalid')).toBe(false);
    expect(isThemeId(null)).toBe(false);
  });

  it('migrates saved sunshine theme to builder (Builder Blocks)', () => {
    expect(migrateThemeId('sunshine')).toBe('builder');
    window.localStorage.setItem(THEME_STORAGE_KEY, 'sunshine');
    expect(loadTheme()).toBe('builder');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('builder');
  });

  it('falls back to default world when unset or invalid', () => {
    expect(loadTheme()).toBe(DEFAULT_THEME);
    window.localStorage.setItem(THEME_STORAGE_KEY, 'nope');
    expect(loadTheme()).toBe(DEFAULT_THEME);
  });

  it('saves and loads a chosen world', () => {
    saveTheme('space');
    expect(loadTheme()).toBe('space');
    saveTheme('builder');
    expect(loadTheme()).toBe('builder');
  });

  it('exports fixed button colors independent of world', () => {
    expect(FIXED_BUTTON_COLORS.speak.bg).toBe('#f97316');
    expect(FIXED_BUTTON_COLORS.read.bg).toBe('#2563eb');
    expect(FIXED_BUTTON_COLORS.print.bg).toBe('#16a34a');
    expect(FIXED_BUTTON_COLORS.newSentence.bg).toBe('#f1f5f9');
  });
});
