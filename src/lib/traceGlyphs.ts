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
 * Vertical extents (outer edge, with R = TUBE_OUTER_WIDTH / 2 = 10.5):
 *   - Baseline:  y = 0      (centerline y = -10.5)
 *   - X-height:  y = -87    (centerline y = -76.5)
 *   - Cap/Asc:   y = -129   (centerline y = -118.5)
 *   - Lower t:   y = -115   (centerline y = -104.5)
 *   - Descender: y = +47    (centerline y = +36.5)
 *
 * All 62 glyphs and their start-dot positions are modeled directly on Nick's 3 reference drawings
 * (uppercase A-Z, lowercase b-z + matching single-story a, digits 0-9).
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
/** Outer tube width in normalized units (0.21 × H). */
export const TUBE_OUTER_WIDTH_UNITS = 21;
/** Half of outer tube width (outer ink extends this far from centerline). */
export const TUBE_HALF_WIDTH_UNITS = TUBE_OUTER_WIDTH_UNITS / 2;
/** Outline border thickness as a multiple of H (with a 1.1 pt print floor in TraceGlyph). */
export const TUBE_OUTLINE_MULT = 0.032;
/** Horizontal breathing room left on each side of the glyph inside its box, × H. */
export const OUTLINE_SIDE_PAD_MULT = 0.025;
/** Start-dot radius as a fraction of the inner white channel width (0.47 → 94% of channel). */
export const START_DOT_CHANNEL_RATIO = 0.47;

/** Fallback font sizing for punctuation / unlisted characters (hollow Andika Bold). */
export const OUTLINE_TRACE_FONT_MULT = 1.6;
export const OUTLINE_STROKE_MULT = 0.034;

export const VECTOR_GLYPHS: Record<string, VectorGlyph> = {
  // ── Uppercase A–Z ─────────────────────────────────────────────────────────
  A: {
    paths: ['M 0 -118.5 L -28 -10.5', 'M 0 -118.5 L 28 -10.5', 'M -18 -44 L 18 -44'],
    dots: [[0, -118.5], [-18, -44]],
    centerBoundsX: [-28, 28],
    centerBoundsY: [-118.5, -10.5],
  },
  B: {
    paths: [
      'M -24 -118.5 L -24 -10.5',
      'M -24 -118.5 L 2 -118.5 C 25 -118.5 25 -66 2 -66 L -24 -66',
      'M -24 -66 L 5 -66 C 30 -66 30 -10.5 5 -10.5 L -24 -10.5',
    ],
    dots: [[-24, -118.5]],
    centerBoundsX: [-24, 26],
    centerBoundsY: [-118.5, -10.5],
  },
  C: {
    paths: ['M 24 -96 C 14 -124 -27 -124 -27 -64.5 C -27 -5 14 -5 24 -33'],
    dots: [[24, -96]],
    centerBoundsX: [-27, 24],
    centerBoundsY: [-118.5, -10.5],
  },
  D: {
    paths: ['M -24 -118.5 L -24 -10.5 L -3 -10.5 C 31 -10.5 31 -118.5 -3 -118.5 Z'],
    dots: [[-24, -118.5]],
    centerBoundsX: [-24, 26],
    centerBoundsY: [-118.5, -10.5],
  },
  E: {
    paths: [
      'M -22 -118.5 L -22 -10.5',
      'M -22 -118.5 L 24 -118.5',
      'M -22 -65 L 20 -65',
      'M -22 -10.5 L 24 -10.5',
    ],
    dots: [[-22, -118.5], [-22, -65], [-22, -10.5]],
    centerBoundsX: [-22, 24],
    centerBoundsY: [-118.5, -10.5],
  },
  F: {
    paths: ['M -22 -118.5 L -22 -10.5', 'M -22 -118.5 L 24 -118.5', 'M -22 -65 L 19 -65'],
    dots: [[-22, -118.5], [-22, -65]],
    centerBoundsX: [-22, 24],
    centerBoundsY: [-118.5, -10.5],
  },
  G: {
    paths: ['M 24 -96 C 14 -124 -27 -124 -27 -64.5 C -27 -5 16 -5 26 -32 L 26 -62 L 4 -62'],
    dots: [[24, -96]],
    centerBoundsX: [-27, 26],
    centerBoundsY: [-118.5, -10.5],
  },
  H: {
    paths: ['M -24 -118.5 L -24 -10.5', 'M 24 -118.5 L 24 -10.5', 'M -24 -65 L 24 -65'],
    dots: [[-24, -118.5], [24, -118.5], [-24, -65]],
    centerBoundsX: [-24, 24],
    centerBoundsY: [-118.5, -10.5],
  },
  I: {
    paths: ['M 0 -118.5 L 0 -10.5'],
    dots: [[0, -118.5]],
    centerBoundsX: [0, 0],
    centerBoundsY: [-118.5, -10.5],
  },
  J: {
    paths: ['M 15 -118.5 L 15 -42 C 15 -6 -22 -6 -22 -38'],
    dots: [[15, -118.5]],
    centerBoundsX: [-22, 15],
    centerBoundsY: [-118.5, -10.5],
  },
  K: {
    paths: ['M -23 -118.5 L -23 -10.5', 'M 24 -118.5 L -16 -64.5 L 25 -10.5'],
    dots: [[-23, -118.5], [24, -118.5]],
    centerBoundsX: [-23, 25],
    centerBoundsY: [-118.5, -10.5],
  },
  L: {
    paths: ['M -22 -118.5 L -22 -10.5 L 24 -10.5'],
    dots: [[-22, -118.5]],
    centerBoundsX: [-22, 24],
    centerBoundsY: [-118.5, -10.5],
  },
  M: {
    paths: ['M -44 -10.5 L -44 -118.5 L 0 -28 L 44 -118.5 L 44 -10.5'],
    dots: [[-44, -118.5]],
    centerBoundsX: [-44, 44],
    centerBoundsY: [-118.5, -10.5],
  },
  N: {
    paths: ['M -25 -10.5 L -25 -118.5 L 25 -10.5 L 25 -118.5'],
    dots: [[-25, -118.5]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-118.5, -10.5],
  },
  O: {
    paths: ['M 27 -64.5 A 27 54 0 1 0 -27 -64.5 A 27 54 0 1 0 27 -64.5 Z'],
    dots: [[20.1, -100.6]],
    centerBoundsX: [-27, 27],
    centerBoundsY: [-118.5, -10.5],
  },
  P: {
    paths: ['M -23 -10.5 L -23 -118.5 L 3 -118.5 C 28 -118.5 28 -61 3 -61 L -23 -61'],
    dots: [[-23, -118.5]],
    centerBoundsX: [-23, 26],
    centerBoundsY: [-118.5, -10.5],
  },
  Q: {
    paths: [
      'M 26 -64.5 A 26 54 0 1 0 -26 -64.5 A 26 54 0 1 0 26 -64.5 Z',
      'M 4 -32 L 28 -8',
    ],
    dots: [[19.3, -100.6], [4, -32]],
    centerBoundsX: [-26, 28],
    centerBoundsY: [-118.5, -8],
  },
  R: {
    paths: [
      'M -23 -10.5 L -23 -118.5 L 3 -118.5 C 27 -118.5 27 -62 3 -62 L -23 -62',
      'M -2 -62 L 25 -10.5',
    ],
    dots: [[-23, -118.5]],
    centerBoundsX: [-23, 25],
    centerBoundsY: [-118.5, -10.5],
  },
  S: {
    paths: ['M 22 -102 C 14 -123 -23 -122 -23 -93 C -23 -66 25 -64 25 -36 C 25 -7 -16 -6 -24 -29'],
    dots: [[22, -102]],
    centerBoundsX: [-24, 25],
    centerBoundsY: [-118.5, -10.5],
  },
  T: {
    paths: ['M -27 -118.5 L 27 -118.5', 'M 0 -118.5 L 0 -10.5'],
    dots: [[-27, -118.5], [0, -118.5]],
    centerBoundsX: [-27, 27],
    centerBoundsY: [-118.5, -10.5],
  },
  U: {
    paths: ['M -25 -118.5 L -25 -42 C -25 -6 25 -6 25 -42 L 25 -118.5'],
    dots: [[-25, -118.5]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-118.5, -10.5],
  },
  V: {
    paths: ['M -27 -118.5 L 0 -10.5 L 27 -118.5'],
    dots: [[-27, -118.5]],
    centerBoundsX: [-27, 27],
    centerBoundsY: [-118.5, -10.5],
  },
  W: {
    paths: ['M -46 -118.5 L -24 -10.5 L 0 -104 L 24 -10.5 L 46 -118.5'],
    dots: [[-46, -118.5]],
    centerBoundsX: [-46, 46],
    centerBoundsY: [-118.5, -10.5],
  },
  X: {
    paths: ['M -25 -118.5 L 25 -10.5', 'M 25 -118.5 L -25 -10.5'],
    dots: [[-25, -118.5], [25, -118.5]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-118.5, -10.5],
  },
  Y: {
    paths: ['M -26 -118.5 L 0 -61 L 26 -118.5', 'M 0 -61 L 0 -10.5'],
    dots: [[-26, -118.5], [0, -61]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-118.5, -10.5],
  },
  Z: {
    paths: ['M -25 -118.5 L 25 -118.5 L -25 -10.5 L 25 -10.5'],
    dots: [[-25, -118.5]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-118.5, -10.5],
  },

  // ── Lowercase a–z ─────────────────────────────────────────────────────────
  a: {
    paths: [
      'M 23 -60 C 14 -81 -25 -81 -25 -43.5 C -25 -6 14 -6 23 -27',
      'M 23 -76.5 L 23 -10.5',
    ],
    dots: [[20, -62]],
    centerBoundsX: [-25, 23],
    centerBoundsY: [-76.5, -10.5],
  },
  b: {
    paths: [
      'M -23 -118.5 L -23 -10.5',
      'M -23 -60 C -14 -81 25 -81 25 -43.5 C 25 -6 -14 -6 -23 -27',
    ],
    dots: [[-23, -118.5]],
    centerBoundsX: [-23, 25],
    centerBoundsY: [-118.5, -10.5],
  },
  c: {
    paths: ['M 23 -62 C 13 -82 -25 -81 -25 -43.5 C -25 -6 13 -5 23 -25'],
    dots: [[23, -62]],
    centerBoundsX: [-25, 23],
    centerBoundsY: [-76.5, -10.5],
  },
  d: {
    paths: [
      'M 23 -60 C 14 -81 -25 -81 -25 -43.5 C -25 -6 14 -6 23 -27',
      'M 23 -118.5 L 23 -10.5',
    ],
    dots: [[20, -62]],
    centerBoundsX: [-25, 23],
    centerBoundsY: [-118.5, -10.5],
  },
  e: {
    paths: ['M -24 -45 L 25 -45 C 25 -81 -26 -82 -26 -43.5 C -26 -6 14 -5 23 -22'],
    dots: [[-21, -45]],
    centerBoundsX: [-26, 25],
    centerBoundsY: [-76.5, -10.5],
  },
  f: {
    paths: ['M 12 -115 C 4 -122 -2 -119 -2 -105 L -2 -10.5', 'M -13 -76 L 11 -76'],
    dots: [[12, -115], [-13, -76]],
    centerBoundsX: [-13, 12],
    centerBoundsY: [-118.5, -10.5],
  },
  g: {
    paths: [
      'M 23 -60 C 14 -81 -25 -81 -25 -43.5 C -25 -6 14 -6 23 -27',
      'M 23 -76.5 L 23 13 C 23 40 -14 40 -22 23',
    ],
    dots: [[20, -62]],
    centerBoundsX: [-25, 23],
    centerBoundsY: [-76.5, 36.5],
  },
  h: {
    paths: ['M -22 -118.5 L -22 -10.5', 'M -22 -54 C -18 -80 22 -82 22 -54 L 22 -10.5'],
    dots: [[-22, -118.5]],
    centerBoundsX: [-22, 22],
    centerBoundsY: [-118.5, -10.5],
  },
  i: {
    paths: ['M 0 -76.5 L 0 -10.5'],
    dots: [[0, -76.5], [0, -106]],
    tittle: [0, -106],
    centerBoundsX: [0, 0],
    centerBoundsY: [-106, -10.5],
  },
  j: {
    paths: ['M 5 -76.5 L 5 14 C 5 39 -12 39 -13 26'],
    dots: [[5, -76.5], [5, -106]],
    tittle: [5, -106],
    centerBoundsX: [-13, 5],
    centerBoundsY: [-106, 36.5],
  },
  k: {
    paths: ['M -22 -118.5 L -22 -10.5', 'M 22 -76.5 L -16 -44 L 23 -10.5'],
    dots: [[-22, -118.5], [22, -76.5]],
    centerBoundsX: [-22, 23],
    centerBoundsY: [-118.5, -10.5],
  },
  l: {
    paths: ['M 0 -118.5 L 0 -10.5'],
    dots: [[0, -118.5]],
    centerBoundsX: [0, 0],
    centerBoundsY: [-118.5, -10.5],
  },
  m: {
    paths: [
      'M -44 -76.5 L -44 -10.5',
      'M -44 -54 C -40 -80 0 -80 0 -54 L 0 -10.5',
      'M 0 -54 C 4 -80 44 -80 44 -54 L 44 -10.5',
    ],
    dots: [[-44, -76.5]],
    centerBoundsX: [-44, 44],
    centerBoundsY: [-76.5, -10.5],
  },
  n: {
    paths: ['M -22 -76.5 L -22 -10.5', 'M -22 -54 C -18 -80 22 -82 22 -54 L 22 -10.5'],
    dots: [[-22, -76.5]],
    centerBoundsX: [-22, 22],
    centerBoundsY: [-76.5, -10.5],
  },
  o: {
    paths: ['M 26 -43.5 A 26 33 0 1 0 -26 -43.5 A 26 33 0 1 0 26 -43.5 Z'],
    dots: [[19.9, -64.7]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-76.5, -10.5],
  },
  p: {
    paths: [
      'M -23 -76.5 L -23 36.5',
      'M -23 -60 C -14 -81 25 -81 25 -43.5 C 25 -6 -14 -6 -23 -27',
    ],
    dots: [[-23, -76.5]],
    centerBoundsX: [-23, 25],
    centerBoundsY: [-76.5, 36.5],
  },
  q: {
    paths: [
      'M 17 -60 C 8 -81 -26 -81 -26 -43.5 C -26 -6 8 -6 17 -27',
      'M 17 -76.5 L 17 36.5 L 28 22',
    ],
    dots: [[14, -62]],
    centerBoundsX: [-26, 28],
    centerBoundsY: [-76.5, 36.5],
  },
  r: {
    paths: ['M -13 -76.5 L -13 -10.5', 'M -13 -54 C -9 -78 6 -79 15 -70'],
    dots: [[-13, -76.5]],
    centerBoundsX: [-13, 15],
    centerBoundsY: [-76.5, -10.5],
  },
  s: {
    paths: ['M 21 -65 C 13 -80 -21 -79 -21 -61 C -21 -44 22 -42 22 -26 C 22 -8 -15 -7 -22 -21'],
    dots: [[21, -65]],
    centerBoundsX: [-22, 22],
    centerBoundsY: [-76.5, -10.5],
  },
  t: {
    paths: ['M 0 -104.5 L 0 -10.5', 'M -13 -76 L 13 -76'],
    dots: [[0, -104.5], [-13, -76]],
    centerBoundsX: [-13, 13],
    centerBoundsY: [-104.5, -10.5],
  },
  u: {
    paths: ['M -22 -76.5 L -22 -34 C -22 -8 18 -8 22 -34', 'M 22 -76.5 L 22 -10.5'],
    dots: [[-22, -76.5]],
    centerBoundsX: [-22, 22],
    centerBoundsY: [-76.5, -10.5],
  },
  v: {
    paths: ['M -23 -76.5 L 0 -10.5 L 23 -76.5'],
    dots: [[-23, -76.5]],
    centerBoundsX: [-23, 23],
    centerBoundsY: [-76.5, -10.5],
  },
  w: {
    paths: ['M -44 -76.5 L -22 -10.5 L 0 -68 L 22 -10.5 L 44 -76.5'],
    dots: [[-44, -76.5]],
    centerBoundsX: [-44, 44],
    centerBoundsY: [-76.5, -10.5],
  },
  x: {
    paths: ['M -22 -76.5 L 22 -10.5', 'M 22 -76.5 L -22 -10.5'],
    dots: [[-22, -76.5], [22, -76.5]],
    centerBoundsX: [-22, 22],
    centerBoundsY: [-76.5, -10.5],
  },
  y: {
    paths: ['M -22 -76.5 L 0 -20', 'M 22 -76.5 L -12 36.5'],
    dots: [[-22, -76.5], [22, -76.5]],
    centerBoundsX: [-22, 22],
    centerBoundsY: [-76.5, 36.5],
  },
  z: {
    paths: ['M -22 -76.5 L 22 -76.5 L -22 -10.5 L 22 -10.5'],
    dots: [[-22, -76.5]],
    centerBoundsX: [-22, 22],
    centerBoundsY: [-76.5, -10.5],
  },

  // ── Digits 0–9 ────────────────────────────────────────────────────────────
  0: {
    paths: ['M 24 -64.5 A 24 54 0 1 0 -24 -64.5 A 24 54 0 1 0 24 -64.5 Z'],
    dots: [[17.8, -100.6]],
    centerBoundsX: [-24, 24],
    centerBoundsY: [-118.5, -10.5],
  },
  1: {
    paths: ['M 0 -118.5 L 0 -10.5'],
    dots: [[0, -118.5]],
    centerBoundsX: [0, 0],
    centerBoundsY: [-118.5, -10.5],
  },
  2: {
    paths: ['M -22 -92 C -19 -122 23 -122 23 -91 C 23 -66 -12 -29 -24 -10.5 L 24 -10.5'],
    dots: [[-22, -92]],
    centerBoundsX: [-24, 24],
    centerBoundsY: [-118.5, -10.5],
  },
  3: {
    paths: [
      'M -21 -100 C -13 -122 22 -120 22 -93 C 22 -73 4 -66 -8 -66 C 6 -66 25 -57 25 -34 C 25 -7 -14 -7 -23 -27',
    ],
    dots: [[-21, -100]],
    centerBoundsX: [-23, 25],
    centerBoundsY: [-118.5, -10.5],
  },
  4: {
    paths: ['M -22 -118.5 L -22 -58 L 21 -58', 'M 21 -118.5 L 21 -10.5'],
    dots: [[-22, -118.5], [21, -118.5]],
    centerBoundsX: [-22, 21],
    centerBoundsY: [-118.5, -10.5],
  },
  5: {
    paths: ['M 21 -118.5 L -21 -118.5 L -21 -69 C -4 -80 24 -69 24 -41 C 24 -9 -14 -7 -23 -27'],
    dots: [[-21, -118.5]],
    centerBoundsX: [-23, 24],
    centerBoundsY: [-118.5, -10.5],
  },
  6: {
    paths: ['M 17 -116 C -16 -103 -25 -68 -25 -41 C -25 -7 25 -7 25 -41 C 25 -71 -18 -71 -24 -43'],
    dots: [[17, -116]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-118.5, -10.5],
  },
  7: {
    paths: ['M -24 -118.5 L 24 -118.5 L -12 -10.5'],
    dots: [[-24, -118.5]],
    centerBoundsX: [-24, 24],
    centerBoundsY: [-118.5, -10.5],
  },
  8: {
    paths: [
      'M 0 -68.5 A 20 25 0 1 1 0 -118.5 A 20 25 0 1 1 0 -68.5 Z',
      'M 0 -68.5 A 25 29 0 1 1 0 -10.5 A 25 29 0 1 1 0 -68.5 Z',
    ],
    dots: [[15.3, -109.6]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-118.5, -10.5],
  },
  9: {
    paths: [
      'M 22 -86 C 14 -119 -25 -119 -25 -84 C -25 -49 14 -49 22 -71',
      'M 22 -118.5 L 22 -10.5',
    ],
    dots: [[19, -92]],
    centerBoundsX: [-25, 22],
    centerBoundsY: [-118.5, -10.5],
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
  // Crisp outline border: 0.032 × H (~0.9 pt at Medium), floored at 1.1 pt so it never thins on print.
  const outlineIn = Math.max(1.1 / 72, TUBE_OUTLINE_MULT * xHeightIn);
  const innerWidthIn = Math.max(outerWidthIn * 0.45, outerWidthIn - 2 * outlineIn);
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
