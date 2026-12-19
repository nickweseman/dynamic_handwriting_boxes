import { describe, expect, it } from 'vitest';
import { pickPreferredEnglishVoice, tokenizeForReadBack } from '../src/lib/tts.ts';

describe('tokenizeForReadBack', () => {
  it('splits sentences into speakable word tokens while preserving whitespace', () => {
    const tokens = tokenizeForReadBack("I don't like it.\nNext line.");
    const words = tokens.filter((t) => t.speakable).map((t) => t.text);
    expect(words).toEqual(['I', "don't", 'like', 'it.', 'Next', 'line.']);
    expect(tokens.map((t) => t.text).join('')).toBe("I don't like it.\nNext line.");
  });

  it('returns empty array for empty text', () => {
    expect(tokenizeForReadBack('')).toEqual([]);
  });
});

describe('pickPreferredEnglishVoice', () => {
  it('prefers default en-US voice, then local en-US voice', () => {
    const voices = [
      { name: 'French', lang: 'fr-FR', localService: true, default: true },
      { name: 'Cloud US', lang: 'en-US', localService: false, default: false },
      { name: 'Local US', lang: 'en-US', localService: true, default: false },
    ] as unknown as SpeechSynthesisVoice[];

    expect(pickPreferredEnglishVoice(voices)?.name).toBe('Local US');
  });
});
