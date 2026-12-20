/**
 * Box width multipliers relative to x-height H, per SPEC.md.
 * All width tuning lives in this single module.
 */
export const WIDTH_MULT_WIDE = 1.25;
export const WIDTH_MULT_N = 1.1;
export const WIDTH_MULT_UPPER = 0.94;
export const WIDTH_MULT_DEFAULT = 0.82;
export const WIDTH_MULT_R = 0.62;
export const WIDTH_MULT_NARROW = 0.48;

const WIDE_CHARS = new Set(['m', 'w', 'M', 'W']);

const NARROW_CHARS = new Set([
  // t, f, I moved to default width (Nick, 2026-12-20: wider t/f, barred I).
  'i', 'j', 'l',
  '.', ',', ';', ':', '!', '?', "'", '\u2019', '\u2018', '`', '\u00B4',
]);

export function getCharWidthMult(baseChar: string): number {
  if (WIDE_CHARS.has(baseChar)) return WIDTH_MULT_WIDE;
  if (baseChar === 'N') return WIDTH_MULT_N;
  if (baseChar >= 'A' && baseChar <= 'Z' && baseChar !== 'I') return WIDTH_MULT_UPPER;
  if (baseChar === 'r') return WIDTH_MULT_R;
  if (NARROW_CHARS.has(baseChar)) return WIDTH_MULT_NARROW;
  return WIDTH_MULT_DEFAULT;
}
