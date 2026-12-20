import { describe, expect, it } from 'vitest';
import {
  classifyChar,
  getCharWidthMult,
  segmentGraphemes,
  WIDTH_MULT_DEFAULT,
  WIDTH_MULT_N,
  WIDTH_MULT_NARROW,
  WIDTH_MULT_R,
  WIDTH_MULT_UPPER,
  WIDTH_MULT_WIDE,
} from '../src/engine/index.ts';

describe('classifyChar (exhaustive SPEC.md table)', () => {
  it('classifies all uppercase A-Z including J as tall', () => {
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      const res = classifyChar(ch);
      expect(res.charClass, `Expected ${ch} to be tall`).toBe('tall');
      expect(res.omitTraceGlyph).toBe(false);
    }
  });

  it('classifies lowercase ascenders b d f h k l t as tall', () => {
    for (const ch of 'bdfhklt') {
      expect(classifyChar(ch).charClass, `Expected ${ch} to be tall`).toBe('tall');
    }
  });

  it('classifies lowercase x-height letters a c e i m n o r s u v w x z', () => {
    for (const ch of 'aceimnorsuvwxz') {
      expect(classifyChar(ch).charClass, `Expected ${ch} to be x-height`).toBe('x-height');
    }
  });

  it('classifies lowercase descenders g j p q y as descender', () => {
    for (const ch of 'gjpqy') {
      expect(classifyChar(ch).charClass, `Expected ${ch} to be descender`).toBe('descender');
    }
  });

  it('covers all 26 lowercase letters with no overlap or omission', () => {
    const allLower = 'abcdefghijklmnopqrstuvwxyz';
    const seen = new Set<string>();
    for (const ch of allLower) {
      const c = classifyChar(ch).charClass;
      expect(['tall', 'x-height', 'descender']).toContain(c);
      seen.add(ch);
    }
    expect(seen.size).toBe(26);
  });

  it('classifies digits 0-9 and tall punctuation as tall', () => {
    for (const ch of '0123456789!?()[]{}"\u201C\u201D/\\|') {
      expect(classifyChar(ch).charClass, `Expected ${ch} to be tall`).toBe('tall');
    }
  });

  it('classifies low punctuation . , ; : as punct-low', () => {
    for (const ch of '.,;:') {
      expect(classifyChar(ch).charClass).toBe('punct-low');
    }
  });

  it('classifies high punctuation apostrophes/backtick as punct-high', () => {
    for (const ch of ["'", '\u2019', '\u2018', '`', '\u00B4']) {
      expect(classifyChar(ch).charClass).toBe('punct-high');
    }
  });

  it('classifies mid symbols as mid', () => {
    for (const ch of ['-', '\u2013', '\u2014', '=', '+', '<', '>', '~', '^']) {
      expect(classifyChar(ch).charClass).toBe('mid');
    }
  });

  it('classifies unlisted symbols as symbol without dropping them', () => {
    for (const ch of '@#$%&*') {
      const res = classifyChar(ch);
      expect(res.charClass).toBe('symbol');
      expect(res.omitTraceGlyph).toBe(false);
    }
  });

  it('classifies accented letters by their base letter', () => {
    expect(classifyChar('é').charClass).toBe('x-height');
    expect(classifyChar('ñ').charClass).toBe('x-height');
    expect(classifyChar('É').charClass).toBe('tall');
    expect(classifyChar('ŷ').charClass).toBe('descender');
  });

  it('classifies emoji as symbol with omitTraceGlyph=true and keeps grapheme intact', () => {
    const graphemes = segmentGraphemes('hi 🐶!');
    expect(graphemes).toEqual(['h', 'i', ' ', '🐶', '!']);
    const emojiRes = classifyChar('🐶');
    expect(emojiRes.charClass).toBe('symbol');
    expect(emojiRes.omitTraceGlyph).toBe(true);
  });
});

describe('getCharWidthMult', () => {
  it('assigns exact SPEC.md width multipliers', () => {
    for (const ch of 'mwMW') {
      expect(getCharWidthMult(ch)).toBe(WIDTH_MULT_WIDE);
    }
    expect(getCharWidthMult('N')).toBe(WIDTH_MULT_N);
    for (const ch of 'ABCDEFGHJKLOPQRSTUVXYZ') {
      expect(getCharWidthMult(ch), `Expected ${ch} to be uppercase width`).toBe(WIDTH_MULT_UPPER);
    }
    expect(getCharWidthMult('r')).toBe(WIDTH_MULT_R);
    for (const ch of "ijl.,;:!?'") {
      expect(getCharWidthMult(ch), `Expected ${ch} to be narrow`).toBe(WIDTH_MULT_NARROW);
    }
    for (const ch of 'abcdeghknopqsuvxyztfI') {
      expect(getCharWidthMult(ch), `Expected ${ch} to be default width`).toBe(WIDTH_MULT_DEFAULT);
    }
  });
});
