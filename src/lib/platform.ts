/**
 * Tiny platform hints. Used for dictation wording, and (Phase 3) to pick the iPad AirPrint print
 * geometry, because iOS print scaling cannot be feature-detected (see src/lib/printArea.ts).
 * Speech is always feature-detected, never gated on this. iPadOS 13+ reports a Mac user agent, so an
 * iPad is "MacIntel + touch points".
 */
export type DictationPlatform = 'ipad' | 'windows' | 'other';

export interface PlatformInfo {
  userAgent: string;
  platform?: string;
  maxTouchPoints?: number;
}

export function detectDictationPlatform(info?: PlatformInfo): DictationPlatform {
  const nav =
    info ??
    (typeof navigator !== 'undefined'
      ? {
          userAgent: navigator.userAgent,
          platform: navigator.platform,
          maxTouchPoints: navigator.maxTouchPoints,
        }
      : { userAgent: '' });
  const ua = nav.userAgent ?? '';
  if (/iPad|iPhone|iPod/.test(ua)) return 'ipad';
  if ((nav.platform === 'MacIntel' || /Macintosh/.test(ua)) && (nav.maxTouchPoints ?? 0) > 1) {
    return 'ipad';
  }
  if (/Windows/.test(ua)) return 'windows';
  return 'other';
}

/** Short phrase naming the OS dictation path, used inside "type, paste, or …" messages. */
export function osDictationPhrase(p: DictationPlatform = detectDictationPlatform()): string {
  switch (p) {
    case 'ipad':
      return 'the microphone key on the iPad keyboard';
    case 'windows':
      return 'Win+H voice typing';
    default:
      return "your device's voice typing";
  }
}

/** True when running as an installed Home Screen / standalone app. */
export function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true;
}
