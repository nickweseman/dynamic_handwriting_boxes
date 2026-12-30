export type ThemeId = 'ocean' | 'space' | 'dino' | 'sunshine';

export interface KidTheme {
  id: ThemeId;
  label: string;
  /** Swatch primary color (used for theme-color meta tag and theme picker). */
  swatch: string;
  /** Secondary accent color shown in the theme picker dot. */
  swatchAccent: string;
}

export const DEFAULT_THEME: ThemeId = 'ocean';

export const KID_THEMES: readonly KidTheme[] = [
  { id: 'ocean', label: 'Ocean', swatch: '#0284c7', swatchAccent: '#f97316' },
  { id: 'space', label: 'Space', swatch: '#6366f1', swatchAccent: '#ec4899' },
  { id: 'dino', label: 'Dino', swatch: '#16a34a', swatchAccent: '#ea580c' },
  { id: 'sunshine', label: 'Sunshine', swatch: '#f59e0b', swatchAccent: '#9333ea' },
];

const THEME_STORAGE_KEY = 'dhb:v1:theme';
const VALID_THEMES = new Set<ThemeId>(KID_THEMES.map((t) => t.id));

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && VALID_THEMES.has(value as ThemeId);
}

export function loadTheme(): ThemeId {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemeId(raw) ? raw : DEFAULT_THEME;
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
