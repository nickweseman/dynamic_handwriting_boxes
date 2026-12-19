import type { CharClass } from './types.ts';

const TALL_CHARS = new Set([
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  ...'bdfhklt',
  ...'0123456789',
  '!', '?', '(', ')', '[', ']', '{', '}', '"', '\u201C', '\u201D', '/', '\\', '|',
]);

const X_HEIGHT_CHARS = new Set([...'aceimnorsuvwxz']);

const DESCENDER_CHARS = new Set([...'gjpqy']);

const PUNCT_LOW_CHARS = new Set(['.', ',', ';', ':']);

const PUNCT_HIGH_CHARS = new Set(["'", '\u2019', '`', '\u00B4', '\u2018']);

const MID_CHARS = new Set(['-', '\u2013', '\u2014', '=', '+', '<', '>', '~', '^']);

const EMOJI_OR_PICTOGRAPH_RE = /\p{Extended_Pictographic}/u;

export interface CharClassification {
  charClass: CharClass;
  baseChar: string;
  omitTraceGlyph: boolean;
}

/**
 * Segment a string into user-perceived grapheme clusters so emoji and combining
 * accents stay as a single box instead of splitting across UTF-16 code units.
 */
export function segmentGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

/**
 * Exhaustive character classification per SPEC.md.
 * - Capital J sits on the baseline in both Andika and Dot Trail -> Tall.
 * - Accented letters classify by their NFD base letter.
 * - Emoji / non-text symbols -> Symbol box with omitTraceGlyph=true.
 * - Never drops a character silently.
 */
export function classifyChar(grapheme: string): CharClassification {
  if (!grapheme) {
    return { charClass: 'symbol', baseChar: '', omitTraceGlyph: true };
  }

  if (EMOJI_OR_PICTOGRAPH_RE.test(grapheme)) {
    return { charClass: 'symbol', baseChar: grapheme, omitTraceGlyph: true };
  }

  // Direct lookup first
  const direct = lookupBaseChar(grapheme);
  if (direct) {
    return { charClass: direct, baseChar: grapheme, omitTraceGlyph: false };
  }

  // Decompose accented letters (e.g. é -> e + combining acute)
  const decomposed = grapheme.normalize('NFD');
  const base = Array.from(decomposed)[0] ?? grapheme;
  const fromBase = lookupBaseChar(base);
  if (fromBase) {
    return { charClass: fromBase, baseChar: base, omitTraceGlyph: false };
  }

  // Unlisted symbols / non-ASCII punctuation: never drop silently
  const isPrintableAscii = grapheme.length === 1 && grapheme.charCodeAt(0) >= 0x21 && grapheme.charCodeAt(0) <= 0x7e;
  return {
    charClass: 'symbol',
    baseChar: base,
    omitTraceGlyph: !isPrintableAscii,
  };
}

function lookupBaseChar(ch: string): CharClass | null {
  if (TALL_CHARS.has(ch)) return 'tall';
  if (X_HEIGHT_CHARS.has(ch)) return 'x-height';
  if (DESCENDER_CHARS.has(ch)) return 'descender';
  if (PUNCT_LOW_CHARS.has(ch)) return 'punct-low';
  if (PUNCT_HIGH_CHARS.has(ch)) return 'punct-high';
  if (MID_CHARS.has(ch)) return 'mid';
  return null;
}
