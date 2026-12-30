/**
 * Text-to-speech read-back wrapper using browser speechSynthesis.
 * Supports reading the full transcript aloud and tap-a-word speaking.
 */

export interface SpeakCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
  onBoundary?: (charIndex: number) => void;
}

export interface WordToken {
  text: string;
  speakable: boolean;
}

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

export function pickPreferredEnglishVoice(
  voices: readonly SpeechSynthesisVoice[],
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  const enUs = voices.filter((v) => /^en[-_]US$/i.test(v.lang));
  const enAny = voices.filter((v) => /^en([-_]|$)/i.test(v.lang));
  const pool = enUs.length > 0 ? enUs : enAny.length > 0 ? enAny : voices;

  // Prefer default en-US voice, then local English voice (works offline), then first match
  const defaultVoice = pool.find((v) => v.default);
  if (defaultVoice) return defaultVoice;
  const localVoice = pool.find((v) => v.localService);
  if (localVoice) return localVoice;
  return pool[0] ?? null;
}

export function speakText(text: string, callbacks: SpeakCallbacks = {}): boolean {
  const cleaned = text.trim();
  if (!cleaned || !isTtsSupported()) return false;

  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = 'en-US';
    utterance.rate = 0.95;

    const voice = pickPreferredEnglishVoice(synth.getVoices());
    if (voice) {
      utterance.voice = voice;
    }

    utterance.onstart = () => callbacks.onStart?.();
    utterance.onend = () => callbacks.onEnd?.();
    utterance.onboundary = (event) => {
      if (event.name === 'word' || typeof event.charIndex === 'number') {
        callbacks.onBoundary?.(event.charIndex);
      }
    };
    utterance.onerror = (event) => {
      if (event.error === 'canceled' || event.error === 'interrupted') {
        callbacks.onEnd?.();
        return;
      }
      callbacks.onError?.(`Read-back could not speak (${event.error}).`);
    };

    synth.speak(utterance);
    return true;
  } catch {
    callbacks.onError?.('Read-back is not available right now.');
    return false;
  }
}

export function stopSpeaking(): void {
  if (!isTtsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

/**
 * Splits text into displayable tokens so each word can be tapped for read-back
 * while preserving original spacing/newlines verbatim.
 */
export function tokenizeForReadBack(text: string): WordToken[] {
  if (!text) return [];
  const parts = text.split(/(\s+)/);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => ({
      text: part,
      speakable: /\S/.test(part),
    }));
}
