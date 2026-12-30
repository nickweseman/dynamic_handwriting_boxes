/**
 * Gentle synthesized Web Audio API sound effects (zero external audio files).
 * Respects the Sound effects toggle persisted in localStorage (`dhb:v1:sound`).
 */

export const SOUND_STORAGE_KEY = 'dhb:v1:sound';

export type SoundEffect = 'world' | 'dice' | 'landed' | 'print' | 'sticker';

let sharedCtx: AudioContext | null = null;

export function loadSoundEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (raw === 'false' || raw === '0') return false;
    return true;
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage failures
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    if (!sharedCtx) sharedCtx = new Ctor();
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  peakGain = 0.08,
): void {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

/**
 * Plays a short synthesized sound effect if `enabled` is true.
 * Returns true if audio was triggered, false if muted or unavailable.
 */
export function playSoundEffect(effect: SoundEffect, enabled: boolean): boolean {
  if (!enabled) return false;
  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    switch (effect) {
      case 'world':
        playTone(ctx, 440, 0, 0.11, 'triangle', 0.07);
        playTone(ctx, 587.33, 0.07, 0.14, 'triangle', 0.07);
        return true;
      case 'dice':
        playTone(ctx, 320, 0, 0.05, 'triangle', 0.06);
        playTone(ctx, 420, 0.055, 0.05, 'triangle', 0.06);
        playTone(ctx, 540, 0.11, 0.06, 'triangle', 0.07);
        playTone(ctx, 660, 0.17, 0.13, 'sine', 0.08);
        return true;
      case 'landed':
        playTone(ctx, 523.25, 0, 0.1, 'sine', 0.07);
        playTone(ctx, 659.25, 0.08, 0.14, 'sine', 0.08);
        return true;
      case 'print':
        playTone(ctx, 523.25, 0, 0.11, 'triangle', 0.08);
        playTone(ctx, 659.25, 0.09, 0.11, 'triangle', 0.08);
        playTone(ctx, 783.99, 0.18, 0.14, 'triangle', 0.08);
        playTone(ctx, 1046.5, 0.28, 0.24, 'sine', 0.09);
        return true;
      case 'sticker':
        playTone(ctx, 783.99, 0, 0.1, 'sine', 0.08);
        playTone(ctx, 987.77, 0.08, 0.1, 'sine', 0.08);
        playTone(ctx, 1174.66, 0.16, 0.22, 'sine', 0.09);
        return true;
    }
  } catch {
    return false;
  }
}
