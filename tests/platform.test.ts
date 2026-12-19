import { describe, expect, it } from 'vitest';
import { detectDictationPlatform, osDictationPhrase } from '../src/lib/platform.ts';

describe('detectDictationPlatform', () => {
  it('detects iPadOS desktop-class Safari (Mac UA + touch points)', () => {
    expect(
      detectDictationPlatform({
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
        platform: 'MacIntel',
        maxTouchPoints: 5,
      }),
    ).toBe('ipad');
  });

  it('treats a real Mac (no touch) as other', () => {
    expect(
      detectDictationPlatform({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 0 }),
    ).toBe('other');
  });

  it('detects Windows Edge', () => {
    expect(
      detectDictationPlatform({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edg/159.0', platform: 'Win32', maxTouchPoints: 0 }),
    ).toBe('windows');
  });

  it('names the matching OS dictation path', () => {
    expect(osDictationPhrase('ipad')).toMatch(/microphone key on the iPad keyboard/);
    expect(osDictationPhrase('windows')).toMatch(/Win\+H/);
  });
});
