/**
 * Custom rounded-tube outline trace letters + start dots (Nick's hand-drawn style, 2026-12-19).
 *
 * Each letter/digit (a-z, A-Z, 0-9) is defined as clean SVG centerline paths in a normalized
 * coordinate space where 100 units = 1.0 × x-height H, y points down, y = 0 is the baseline,
 * and x = 0 is the horizontal center of the glyph.
 *
 * Rendering uses a two-pass stroke technique with round caps and round joins:
 *   1. All centerline paths stroked in black at TUBE_OUTER_WIDTH (outer border).
 *   2. The exact same paths stroked in white at (outer - 2 × outline) (hollow channel),
 *      automatically merging overlapping strokes cleanly with zero internal crossing lines.
 *   3. Solid black start-dot circles placed inside the white channel at each stroke start.
 *
 * Proportions (matching Nick's 3 reference drawings: wide, round bowls and sturdy capitals):
 *   - Tube outer width: 19 units (R = 9.5; ~0.183 × cap height, ~0.257 × x-height)
 *   - Baseline:  y = 0     (centerline y = -9.5)
 *   - X-height:  y = -74   (centerline y = -64.5; lowercase o/c/e ~75×74, full round circles)
 *   - Cap/Asc:   y = -104  (centerline y = -94.5; capitals ~78×104, M/W ~118×104)
 *   - Lower t:   y = -95   (centerline y = -85.5)
 *   - Descender: y = +40   (centerline y = +30.5)
 */

export interface VectorGlyph {
  /** Centerline SVG path `d` strings in normalized glyph units (100 = x-height H, y down, x=0 center). */
  readonly paths: readonly string[];
  /** Start-dot positions `[x, y]` in normalized glyph units, in stroke order. */
  readonly dots: ReadonlyArray<readonly [number, number]>;
  /** Optional tittle position `[x, y]` for `i` and `j` (solid when dots on, hollow circle when off). */
  readonly tittle?: readonly [number, number];
  /** Centerline horizontal bounds `[minX, maxX]` in normalized units (outer ink extends ±R beyond). */
  readonly centerBoundsX: readonly [number, number];
  /** Centerline vertical bounds `[minY, maxY]` in normalized units (outer ink extends ±R beyond). */
  readonly centerBoundsY: readonly [number, number];
}

/** Normalized units per 1.0 × x-height H. */
export const GLYPH_UNITS_PER_H = 100;
/** Outer tube width in normalized units (0.19 × H). */
export const TUBE_OUTER_WIDTH_UNITS = 19;
/** Half of outer tube width (outer ink extends this far from centerline). */
export const TUBE_HALF_WIDTH_UNITS = TUBE_OUTER_WIDTH_UNITS / 2;
/** Outline border thickness as a multiple of H (with a 1.0 pt print floor in TraceGlyph). */
export const TUBE_OUTLINE_MULT = 0.028;
/** Horizontal breathing room left on each side of the glyph inside its box, × H. */
export const OUTLINE_SIDE_PAD_MULT = 0.015;
/** Start-dot radius as a fraction of the inner white channel width (0.47 → 94% of channel). */
export const START_DOT_CHANNEL_RATIO = 0.47;

/** Fallback font sizing for punctuation / unlisted characters (hollow Andika Bold). */
export const OUTLINE_TRACE_FONT_MULT = 1.45;
export const OUTLINE_STROKE_MULT = 0.03;

export const VECTOR_GLYPHS: Record<string, VectorGlyph> = {
  // ── Uppercase A–Z (outer height 104, default outer width ~76–79) ──────────
  A: {
    paths: ['M 0 -94.5 L -30 -9.5', 'M 0 -94.5 L 30 -9.5', 'M -19 -36 L 19 -36'],
    dots: [[0, -94.5], [-19, -36]],
    centerBoundsX: [-30, 30],
    centerBoundsY: [-94.5, -9.5],
  },
  B: {
    paths: [
      'M -27 -94.5 L -27 -9.5',
      'M -27 -94.5 L 4 -94.5 C 29 -94.5 29 -53 4 -53 L -27 -53',
      'M -27 -53 L 7 -53 C 33 -53 33 -9.5 7 -9.5 L -27 -9.5',
    ],
    dots: [[-27, -94.5]],
    centerBoundsX: [-27, 29],
    centerBoundsY: [-94.5, -9.5],
  },
  C: {
    paths: ['M 27 -77 C 16 -100 -30 -100 -30 -52 C -30 -4 16 -4 27 -27'],
    dots: [[27, -77]],
    centerBoundsX: [-30, 27],
    centerBoundsY: [-94.5, -9.5],
  },
  D: {
    paths: ['M -27 -94.5 L -27 -9.5 L -2 -9.5 C 35 -9.5 35 -94.5 -2 -94.5 Z'],
    dots: [[-27, -94.5]],
    centerBoundsX: [-27, 29],
    centerBoundsY: [-94.5, -9.5],
  },
  E: {
    paths: [
      'M -26 -94.5 L -26 -9.5',
      'M -26 -94.5 L 27 -94.5',
      'M -26 -52 L 22 -52',
      'M -26 -9.5 L 27 -9.5',
    ],
    dots: [[-26, -94.5], [-26, -52], [-26, -9.5]],
    centerBoundsX: [-26, 27],
    centerBoundsY: [-94.5, -9.5],
  },
  F: {
    paths: ['M -25 -94.5 L -25 -9.5', 'M -25 -94.5 L 27 -94.5', 'M -25 -52 L 22 -52'],
    dots: [[-25, -94.5], [-25, -52]],
    centerBoundsX: [-25, 27],
    centerBoundsY: [-94.5, -9.5],
  },
  G: {
    paths: ['M 27 -77 C 16 -100 -30 -100 -30 -52 C -30 -4 18 -4 29 -26 L 29 -50 L 5 -50'],
    dots: [[27, -77]],
    centerBoundsX: [-30, 29],
    centerBoundsY: [-94.5, -9.5],
  },
  H: {
    paths: ['M -28 -94.5 L -28 -9.5', 'M 28 -94.5 L 28 -9.5', 'M -28 -52 L 28 -52'],
    dots: [[-28, -94.5], [28, -94.5], [-28, -52]],
    centerBoundsX: [-28, 28],
    centerBoundsY: [-94.5, -9.5],
  },
  I: {
    paths: ['M 0 -94.5 L 0 -9.5'],
    dots: [[0, -94.5]],
    centerBoundsX: [0, 0],
    centerBoundsY: [-94.5, -9.5],
  },
  J: {
    paths: ['M 18 -94.5 L 18 -34 C 18 -5 -24 -5 -24 -32'],
    dots: [[18, -94.5]],
    centerBoundsX: [-24, 18],
    centerBoundsY: [-94.5, -9.5],
  },
  K: {
    paths: ['M -26 -94.5 L -26 -9.5', 'M 27 -94.5 L -18 -52 L 28 -9.5'],
    dots: [[-26, -94.5], [27, -94.5]],
    centerBoundsX: [-26, 28],
    centerBoundsY: [-94.5, -9.5],
  },
  L: {
    paths: ['M -26 -94.5 L -26 -9.5 L 27 -9.5'],
    dots: [[-26, -94.5]],
    centerBoundsX: [-26, 27],
    centerBoundsY: [-94.5, -9.5],
  },
  M: {
    paths: ['M -48 -9.5 L -48 -94.5 L 0 -22 L 48 -94.5 L 48 -9.5'],
    dots: [[-48, -94.5]],
    centerBoundsX: [-48, 48],
    centerBoundsY: [-94.5, -9.5],
  },
  N: {
    paths: ['M -28 -9.5 L -28 -94.5 L 28 -9.5 L 28 -94.5'],
    dots: [[-28, -94.5]],
    centerBoundsX: [-28, 28],
    centerBoundsY: [-94.5, -9.5],
  },
  O: {
    paths: ['M 30 -52 A 30 42.5 0 1 0 -30 -52 A 30 42.5 0 1 0 30 -52 Z'],
    dots: [[22.3, -80.4]],
    centerBoundsX: [-30, 30],
    centerBoundsY: [-94.5, -9.5],
  },
  P: {
    paths: ['M -26 -9.5 L -26 -94.5 L 4 -94.5 C 32 -94.5 32 -48 4 -48 L -26 -48'],
    dots: [[-26, -94.5]],
    centerBoundsX: [-26, 29],
    centerBoundsY: [-94.5, -9.5],
  },
  Q: {
    paths: [
      'M 29 -52 A 29 42.5 0 1 0 -29 -52 A 29 42.5 0 1 0 29 -52 Z',
      'M 6 -26 L 30 -7',
    ],
    dots: [[21.6, -80.4], [6, -26]],
    centerBoundsX: [-29, 30],
    centerBoundsY: [-94.5, -7],
  },
  R: {
    paths: [
      'M -26 -9.5 L -26 -94.5 L 4 -94.5 C 31 -94.5 31 -49 4 -49 L -26 -49',
      'M -2 -49 L 28 -9.5',
    ],
    dots: [[-26, -94.5]],
    centerBoundsX: [-26, 28],
    centerBoundsY: [-94.5, -9.5],
  },
  S: {
    paths: ['M 25 -82 C 16 -99 -27 -98 -27 -75 C -27 -53 28 -51 28 -29 C 28 -6 -18 -5 -28 -23'],
    dots: [[25, -82]],
    centerBoundsX: [-28, 28],
    centerBoundsY: [-94.5, -9.5],
  },
  T: {
    paths: ['M -30 -94.5 L 30 -94.5', 'M 0 -94.5 L 0 -9.5'],
    dots: [[-30, -94.5], [0, -94.5]],
    centerBoundsX: [-30, 30],
    centerBoundsY: [-94.5, -9.5],
  },
  U: {
    paths: ['M -28 -94.5 L -28 -35 C -28 -5 28 -5 28 -35 L 28 -94.5'],
    dots: [[-28, -94.5]],
    centerBoundsX: [-28, 28],
    centerBoundsY: [-94.5, -9.5],
  },
  V: {
    paths: ['M -30 -94.5 L 0 -9.5 L 30 -94.5'],
    dots: [[-30, -94.5]],
    centerBoundsX: [-30, 30],
    centerBoundsY: [-94.5, -9.5],
  },
  W: {
    paths: ['M -49 -94.5 L -26 -9.5 L 0 -84 L 26 -9.5 L 49 -94.5'],
    dots: [[-49, -94.5]],
    centerBoundsX: [-49, 49],
    centerBoundsY: [-94.5, -9.5],
  },
  X: {
    paths: ['M -28 -94.5 L 28 -9.5', 'M 28 -94.5 L -28 -9.5'],
    dots: [[-28, -94.5], [28, -94.5]],
    centerBoundsX: [-28, 28],
    centerBoundsY: [-94.5, -9.5],
  },
  Y: {
    paths: ['M -29 -94.5 L 0 -49 L 29 -94.5', 'M 0 -49 L 0 -9.5'],
    dots: [[-29, -94.5], [0, -49]],
    centerBoundsX: [-29, 29],
    centerBoundsY: [-94.5, -9.5],
  },
  Z: {
    paths: ['M -28 -94.5 L 28 -94.5 L -28 -9.5 L 28 -9.5'],
    dots: [[-28, -94.5]],
    centerBoundsX: [-28, 28],
    centerBoundsY: [-94.5, -9.5],
  },

  // ── Lowercase a–z (outer x-height 74, wide round bowls ~75×74) ────────────
  a: {
    paths: [
      'M 27 -51 C 16 -69 -28 -69 -28 -37 C -28 -5 16 -5 27 -23',
      'M 27 -64.5 L 27 -9.5',
    ],
    dots: [[23, -53]],
    centerBoundsX: [-28, 27],
    centerBoundsY: [-64.5, -9.5],
  },
  b: {
    paths: [
      'M -27 -94.5 L -27 -9.5',
      'M -27 -51 C -16 -69 28 -69 28 -37 C 28 -5 -16 -5 -27 -23',
    ],
    dots: [[-27, -94.5]],
    centerBoundsX: [-27, 28],
    centerBoundsY: [-94.5, -9.5],
  },
  c: {
    paths: ['M 27 -53 C 16 -70 -28 -69 -28 -37 C -28 -5 16 -4 27 -21'],
    dots: [[27, -53]],
    centerBoundsX: [-28, 27],
    centerBoundsY: [-64.5, -9.5],
  },
  d: {
    paths: [
      'M 27 -51 C 16 -69 -28 -69 -28 -37 C -28 -5 16 -5 27 -23',
      'M 27 -94.5 L 27 -9.5',
    ],
    dots: [[23, -53]],
    centerBoundsX: [-28, 27],
    centerBoundsY: [-94.5, -9.5],
  },
  e: {
    paths: ['M -27 -38 L 28 -38 C 28 -69 -29 -70 -29 -37 C -29 -5 16 -4 26 -19'],
    dots: [[-23, -38]],
    centerBoundsX: [-29, 28],
    centerBoundsY: [-64.5, -9.5],
  },
  f: {
    paths: ['M 12 -92 C 4 -98 -2 -96 -2 -84 L -2 -9.5', 'M -13 -64 L 11 -64'],
    dots: [[12, -92], [-13, -64]],
    centerBoundsX: [-13, 12],
    centerBoundsY: [-94.5, -9.5],
  },
  g: {
    paths: [
      'M 27 -51 C 16 -69 -28 -69 -28 -37 C -28 -5 16 -5 27 -23',
      'M 27 -64.5 L 27 11 C 27 34 -16 34 -25 20',
    ],
    dots: [[23, -53]],
    centerBoundsX: [-28, 27],
    centerBoundsY: [-64.5, 30.5],
  },
  h: {
    paths: ['M -26 -94.5 L -26 -9.5', 'M -26 -46 C -21 -68 26 -70 26 -46 L 26 -9.5'],
    dots: [[-26, -94.5]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-94.5, -9.5],
  },
  i: {
    paths: ['M 0 -64.5 L 0 -9.5'],
    dots: [[0, -64.5], [0, -89]],
    tittle: [0, -89],
    centerBoundsX: [0, 0],
    centerBoundsY: [-89, -9.5],
  },
  j: {
    paths: ['M 6 -64.5 L 6 12 C 6 33 -12 33 -13 22'],
    dots: [[6, -64.5], [6, -89]],
    tittle: [6, -89],
    centerBoundsX: [-13, 6],
    centerBoundsY: [-89, 30.5],
  },
  k: {
    paths: ['M -25 -94.5 L -25 -9.5', 'M 25 -64.5 L -18 -37 L 26 -9.5'],
    dots: [[-25, -94.5], [25, -64.5]],
    centerBoundsX: [-25, 26],
    centerBoundsY: [-94.5, -9.5],
  },
  l: {
    paths: ['M 0 -94.5 L 0 -9.5'],
    dots: [[0, -94.5]],
    centerBoundsX: [0, 0],
    centerBoundsY: [-94.5, -9.5],
  },
  m: {
    paths: [
      'M -48 -64.5 L -48 -9.5',
      'M -48 -46 C -43 -68 0 -68 0 -46 L 0 -9.5',
      'M 0 -46 C 5 -68 48 -68 48 -46 L 48 -9.5',
    ],
    dots: [[-48, -64.5]],
    centerBoundsX: [-48, 48],
    centerBoundsY: [-64.5, -9.5],
  },
  n: {
    paths: ['M -26 -64.5 L -26 -9.5', 'M -26 -46 C -21 -68 26 -70 26 -46 L 26 -9.5'],
    dots: [[-26, -64.5]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-64.5, -9.5],
  },
  o: {
    paths: ['M 28 -37 A 28 27.5 0 1 0 -28 -37 A 28 27.5 0 1 0 28 -37 Z'],
    dots: [[22.1, -53.9]],
    centerBoundsX: [-28, 28],
    centerBoundsY: [-64.5, -9.5],
  },
  p: {
    paths: [
      'M -27 -64.5 L -27 30.5',
      'M -27 -51 C -16 -69 28 -69 28 -37 C 28 -5 -16 -5 -27 -23',
    ],
    dots: [[-27, -64.5]],
    centerBoundsX: [-27, 28],
    centerBoundsY: [-64.5, 30.5],
  },
  q: {
    paths: [
      'M 19 -51 C 9 -69 -29 -69 -29 -37 C -29 -5 9 -5 19 -23',
      'M 19 -64.5 L 19 30.5 L 29 19',
    ],
    dots: [[15, -53]],
    centerBoundsX: [-29, 29],
    centerBoundsY: [-64.5, 30.5],
  },
  r: {
    paths: ['M -15 -64.5 L -15 -9.5', 'M -15 -46 C -10 -67 8 -68 18 -59'],
    dots: [[-15, -64.5]],
    centerBoundsX: [-15, 18],
    centerBoundsY: [-64.5, -9.5],
  },
  s: {
    paths: ['M 24 -55 C 15 -68 -24 -67 -24 -52 C -24 -37 25 -36 25 -22 C 25 -6 -17 -5 -25 -18'],
    dots: [[24, -55]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-64.5, -9.5],
  },
  t: {
    paths: ['M 0 -85.5 L 0 -9.5', 'M -13 -64 L 13 -64'],
    dots: [[0, -85.5], [-13, -64]],
    centerBoundsX: [-13, 13],
    centerBoundsY: [-85.5, -9.5],
  },
  u: {
    paths: ['M -26 -64.5 L -26 -29 C -26 -6 21 -6 26 -29', 'M 26 -64.5 L 26 -9.5'],
    dots: [[-26, -64.5]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-64.5, -9.5],
  },
  v: {
    paths: ['M -27 -64.5 L 0 -9.5 L 27 -64.5'],
    dots: [[-27, -64.5]],
    centerBoundsX: [-27, 27],
    centerBoundsY: [-64.5, -9.5],
  },
  w: {
    paths: ['M -48 -64.5 L -24 -9.5 L 0 -58 L 24 -9.5 L 48 -64.5'],
    dots: [[-48, -64.5]],
    centerBoundsX: [-48, 48],
    centerBoundsY: [-64.5, -9.5],
  },
  x: {
    paths: ['M -26 -64.5 L 26 -9.5', 'M 26 -64.5 L -26 -9.5'],
    dots: [[-26, -64.5], [26, -64.5]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-64.5, -9.5],
  },
  y: {
    paths: ['M -26 -64.5 L 0 -18', 'M 26 -64.5 L -14 30.5'],
    dots: [[-26, -64.5], [26, -64.5]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-64.5, 30.5],
  },
  z: {
    paths: ['M -26 -64.5 L 26 -64.5 L -26 -9.5 L 26 -9.5'],
    dots: [[-26, -64.5]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-64.5, -9.5],
  },

  // ── Digits 0–9 (outer height 104, wider sturdy forms) ─────────────────────
  0: {
    paths: ['M 26 -52 A 26 42.5 0 1 0 -26 -52 A 26 42.5 0 1 0 26 -52 Z'],
    dots: [[19.3, -80.4]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-94.5, -9.5],
  },
  1: {
    paths: ['M 0 -94.5 L 0 -9.5'],
    dots: [[0, -94.5]],
    centerBoundsX: [0, 0],
    centerBoundsY: [-94.5, -9.5],
  },
  2: {
    paths: ['M -26 -74 C -22 -98 26 -98 26 -73 C 26 -53 -14 -24 -28 -9.5 L 28 -9.5'],
    dots: [[-26, -74]],
    centerBoundsX: [-28, 28],
    centerBoundsY: [-94.5, -9.5],
  },
  3: {
    paths: [
      'M -25 -80 C -15 -98 25 -96 25 -74 C 25 -58 5 -53 -9 -53 C 7 -53 28 -46 28 -27 C 28 -6 -16 -6 -27 -22',
    ],
    dots: [[-25, -80]],
    centerBoundsX: [-27, 28],
    centerBoundsY: [-94.5, -9.5],
  },
  4: {
    paths: ['M -25 -94.5 L -25 -46 L 24 -46', 'M 24 -94.5 L 24 -9.5'],
    dots: [[-25, -94.5], [24, -94.5]],
    centerBoundsX: [-25, 24],
    centerBoundsY: [-94.5, -9.5],
  },
  5: {
    paths: ['M 25 -94.5 L -24 -94.5 L -24 -55 C -4 -64 28 -55 28 -33 C 28 -7 -16 -6 -27 -22'],
    dots: [[-24, -94.5]],
    centerBoundsX: [-27, 28],
    centerBoundsY: [-94.5, -9.5],
  },
  6: {
    paths: ['M 19 -93 C -18 -82 -28 -54 -28 -33 C -28 -6 28 -6 28 -33 C 28 -57 -20 -57 -27 -35'],
    dots: [[19, -93]],
    centerBoundsX: [-28, 28],
    centerBoundsY: [-94.5, -9.5],
  },
  7: {
    paths: ['M -28 -94.5 L 28 -94.5 L -14 -9.5'],
    dots: [[-28, -94.5]],
    centerBoundsX: [-28, 28],
    centerBoundsY: [-94.5, -9.5],
  },
  8: {
    paths: [
      'M 0 -55.5 A 23 19.5 0 1 1 0 -94.5 A 23 19.5 0 1 1 0 -55.5 Z',
      'M 0 -55.5 A 28 23 0 1 1 0 -9.5 A 28 23 0 1 1 0 -55.5 Z',
    ],
    dots: [[18.8, -86.2]],
    centerBoundsX: [-28, 28],
    centerBoundsY: [-94.5, -9.5],
  },
  9: {
    paths: [
      'M 26 -69 C 16 -96 -28 -96 -28 -67 C -28 -39 16 -39 26 -57',
      'M 26 -94.5 L 26 -9.5',
    ],
    dots: [[22, -74]],
    centerBoundsX: [-28, 26],
    centerBoundsY: [-94.5, -9.5],
  },
};

/** Convenience map of stroke-start dots per character (in normalized glyph units). */
export const START_DOTS: Record<string, ReadonlyArray<readonly [number, number]>> = Object.fromEntries(
  Object.entries(VECTOR_GLYPHS).map(([ch, g]) => [ch, g.dots]),
);

export const START_DOT_CHARS: readonly string[] = Object.keys(VECTOR_GLYPHS);

export interface OutlineGlyphGeometry {
  /** Custom vector glyph when available (a-z, A-Z, 0-9); undefined for punctuation fallback. */
  glyph?: VectorGlyph;
  /** Scale factor converting normalized glyph units to inches (xHeightIn / 100). */
  unitToIn: number;
  /** Horizontal squeeze (≤ 1) if the glyph would otherwise exceed its box width. */
  scaleX: number;
  /** Horizontal center (inches) where glyph x = 0 maps. */
  originXIn: number;
  /** Baseline y (inches) where glyph y = 0 maps. */
  baselineYIn: number;
  /** Outer tube stroke width in inches. */
  outerWidthIn: number;
  /** Inner white channel stroke width in inches. */
  innerWidthIn: number;
  /** Start-dot radius in inches. */
  dotRadiusIn: number;
  /** Start dots in inches (page coordinates). */
  dots: Array<{ xIn: number; yIn: number }>;
  /** Optional tittle coordinate in inches (for `i` and `j`). */
  tittle?: { xIn: number; yIn: number };
  /** Outer ink left/right bounds in inches (for tests). */
  inkLeftIn: number;
  inkRightIn: number;
  /** Fallback Andika font size in inches (used only when glyph is undefined). */
  fontSizeIn: number;
}

/**
 * Compute page-space geometry for one outline trace glyph centered inside its box.
 */
export function outlineGlyphGeometry(
  char: string,
  boxXIn: number,
  boxWidthIn: number,
  baselineYIn: number,
  xHeightIn: number,
): OutlineGlyphGeometry {
  const unitToIn = xHeightIn / GLYPH_UNITS_PER_H;
  const centerX = boxXIn + boxWidthIn / 2;
  const outerWidthIn = TUBE_OUTER_WIDTH_UNITS * unitToIn;
  // Crisp outline border: 0.028 × H (~0.8 pt at Medium), floored at 1.0 pt so it never thins on print.
  const outlineIn = Math.max(1.0 / 72, TUBE_OUTLINE_MULT * xHeightIn);
  const innerWidthIn = Math.max(outerWidthIn * 0.48, outerWidthIn - 2 * outlineIn);
  const dotRadiusIn = innerWidthIn * START_DOT_CHANNEL_RATIO;
  const fontSizeIn = OUTLINE_TRACE_FONT_MULT * xHeightIn;

  const glyph = VECTOR_GLYPHS[char];
  if (!glyph) {
    return {
      unitToIn,
      scaleX: 1,
      originXIn: centerX,
      baselineYIn,
      outerWidthIn,
      innerWidthIn,
      dotRadiusIn,
      dots: [],
      inkLeftIn: boxXIn,
      inkRightIn: boxXIn + boxWidthIn,
      fontSizeIn,
    };
  }

  const [cMinX, cMaxX] = glyph.centerBoundsX;
  const glyphCenterX = (cMinX + cMaxX) / 2;
  const outerSpanUnits = cMaxX - cMinX + TUBE_OUTER_WIDTH_UNITS;
  const outerSpanIn = outerSpanUnits * unitToIn;
  const roomIn = Math.max(0.05, boxWidthIn - 2 * OUTLINE_SIDE_PAD_MULT * xHeightIn);
  const scaleX = Math.min(1, roomIn / outerSpanIn);
  const originXIn = centerX - glyphCenterX * unitToIn * scaleX;

  const dots = glyph.dots.map(([dx, dy]) => ({
    xIn: originXIn + dx * unitToIn * scaleX,
    yIn: baselineYIn + dy * unitToIn,
  }));

  const tittle = glyph.tittle
    ? {
        xIn: originXIn + glyph.tittle[0] * unitToIn * scaleX,
        yIn: baselineYIn + glyph.tittle[1] * unitToIn,
      }
    : undefined;

  const halfOuterIn = TUBE_HALF_WIDTH_UNITS * unitToIn * scaleX;
  const inkLeftIn = originXIn + cMinX * unitToIn * scaleX - halfOuterIn;
  const inkRightIn = originXIn + cMaxX * unitToIn * scaleX + halfOuterIn;

  return {
    glyph,
    unitToIn,
    scaleX,
    originXIn,
    baselineYIn,
    outerWidthIn,
    innerWidthIn,
    dotRadiusIn,
    dots,
    tittle,
    inkLeftIn,
    inkRightIn,
    fontSizeIn,
  };
}
