import { beforeEach, describe, expect, it } from 'vitest';
import {
  loadSoundEnabled,
  playSoundEffect,
  saveSoundEnabled,
} from '../src/lib/sounds.ts';

describe('sound effects toggle', () => {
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

  it('defaults to enabled and persists toggle state', () => {
    expect(loadSoundEnabled()).toBe(true);
    saveSoundEnabled(false);
    expect(loadSoundEnabled()).toBe(false);
    saveSoundEnabled(true);
    expect(loadSoundEnabled()).toBe(true);
  });

  it('never plays audio when sound effects are turned off', () => {
    expect(playSoundEffect('world', false)).toBe(false);
    expect(playSoundEffect('dice', false)).toBe(false);
    expect(playSoundEffect('landed', false)).toBe(false);
    expect(playSoundEffect('print', false)).toBe(false);
    expect(playSoundEffect('sticker', false)).toBe(false);
  });
});
