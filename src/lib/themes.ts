export type ThemeId = 'dino' | 'space' | 'ocean' | 'builder';
export type WorldId = ThemeId;

export interface KidTheme {
  id: ThemeId;
  label: string;
  /** Primary world accent color (used for theme-color meta tag and world chrome). */
  swatch: string;
  /** Secondary world accent color. */
  swatchAccent: string;
}

export const DEFAULT_THEME: ThemeId = 'dino';

export const KID_THEMES: readonly KidTheme[] = [
  { id: 'dino', label: 'Dino Dig', swatch: '#15803d', swatchAccent: '#d97706' },
  { id: 'space', label: 'Space Mission', swatch: '#4f46e5', swatchAccent: '#06b6d4' },
  { id: 'ocean', label: 'Ocean Dive', swatch: '#0284c7', swatchAccent: '#0d9488' },
  { id: 'builder', label: 'Builder Blocks', swatch: '#ca8a04', swatchAccent: '#dc2626' },
];

export const THEME_STORAGE_KEY = 'dhb:v1:theme';
const VALID_THEMES = new Set<ThemeId>(KID_THEMES.map((t) => t.id));

/** Fixed button hex colors identical across every world (never recolored by world themes). */
export const FIXED_BUTTON_COLORS = {
  speak: { bg: '#f97316', hover: '#ea580c', edge: '#c2410c', text: '#ffffff' },
  read: { bg: '#2563eb', hover: '#1d4ed8', edge: '#1e40af', text: '#ffffff' },
  print: { bg: '#16a34a', hover: '#15803d', edge: '#166534', text: '#ffffff' },
  newSentence: { bg: '#f1f5f9', hover: '#e2e8f0', edge: '#cbd5e1', text: '#1e293b' },
} as const;

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && VALID_THEMES.has(value as ThemeId);
}

/**
 * Migrate legacy theme IDs to the 4 Worlds.
 * Saved `sunshine` migrates to `builder` (Builder Blocks).
 */
export function migrateThemeId(raw: unknown): ThemeId {
  if (raw === 'sunshine') return 'builder';
  return isThemeId(raw) ? raw : DEFAULT_THEME;
}

export function loadTheme(): ThemeId {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    const migrated = migrateThemeId(raw);
    if (raw === 'sunshine') {
      window.localStorage.setItem(THEME_STORAGE_KEY, migrated);
    }
    return migrated;
  } catch {
    return DEFAULT_THEME;
  }
}

export function saveTheme(theme: ThemeId): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function applyThemeToDocument(theme: ThemeId): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  const def = KID_THEMES.find((t) => t.id === theme) ?? KID_THEMES[0];
  if (meta) {
    meta.setAttribute('content', def.swatch);
  }
}
