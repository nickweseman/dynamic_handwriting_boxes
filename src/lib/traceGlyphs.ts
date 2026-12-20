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
 * Proportions (matching Nick's 3 reference drawings: wide letters AND wide pencil-friendly channel):
 *   - Tube outer width: 25 units (R = 12.5; ~0.227 × cap height, ~0.29 × x-height)
 *   - Thin crisp outline (0.9 pt floor) so ~75% of the tube is open white tracing channel
 *   - Baseline:  y = 0     (centerline y = -12.5)
 *   - X-height:  y = -86   (centerline y = -73.5; lowercase o/c/e ~80×86, round and open)
 *   - Cap/Asc:   y = -110  (centerline y = -97.5; capitals ~80×110, M/W ~121×110)
 *   - Lower t:   y = -101  (centerline y = -88.5)
 *   - Descender: y = +44   (centerline y = +31.5)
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
/** Outer tube width in normalized units (0.25 × H — roomy enough to fit a pencil line inside). */
export const TUBE_OUTER_WIDTH_UNITS = 25;
/** Half of outer tube width (outer ink extends this far from centerline). */
export const TUBE_HALF_WIDTH_UNITS = TUBE_OUTER_WIDTH_UNITS / 2;
/** Outline border thickness as a multiple of H (with a 0.9 pt print floor in TraceGlyph). */
export const TUBE_OUTLINE_MULT = 0.024;
/** Horizontal breathing room left on each side of the glyph inside its box, × H. */
export const OUTLINE_SIDE_PAD_MULT = 0.01;
/** Start-dot radius as a fraction of the inner white channel width (0.43 → 86% of channel). */
export const START_DOT_CHANNEL_RATIO = 0.43;

/** Fallback font sizing for punctuation / unlisted characters (hollow Andika Bold). */
export const OUTLINE_TRACE_FONT_MULT = 1.45;
export const OUTLINE_STROKE_MULT = 0.028;

export const VECTOR_GLYPHS: Record<string, VectorGlyph> = {
  // ── Uppercase A–Z (outer height 110, default outer width ~78–80) ──────────
  A: {
    paths: ['M 0 -97.5 L -27.5 -12.5', 'M 0 -97.5 L 27.5 -12.5', 'M -17 -39 L 17 -39'],
    dots: [[0, -97.5], [-17, -39]],
    centerBoundsX: [-27.5, 27.5],
    centerBoundsY: [-97.5, -12.5],
  },
  B: {
    paths: [
      'M -25 -97.5 L -25 -12.5',
      'M -25 -97.5 L 3 -97.5 C 26 -97.5 26 -56 3 -56 L -25 -56',
      'M -25 -56 L 6 -56 C 30 -56 30 -12.5 6 -12.5 L -25 -12.5',
    ],
    dots: [[-25, -97.5]],
    centerBoundsX: [-25, 27],
    centerBoundsY: [-97.5, -12.5],
  },
  C: {
    paths: ['M 25 -80 C 14 -103 -27.5 -103 -27.5 -55 C -27.5 -7 14 -7 25 -30'],
    dots: [[25, -80]],
    centerBoundsX: [-27.5, 25],
    centerBoundsY: [-97.5, -12.5],
  },
  D: {
    paths: ['M -25 -97.5 L -25 -12.5 L -2 -12.5 C 32 -12.5 32 -97.5 -2 -97.5 Z'],
    dots: [[-25, -97.5]],
    centerBoundsX: [-25, 27],
    centerBoundsY: [-97.5, -12.5],
  },
  E: {
    paths: [
      'M -24 -97.5 L -24 -12.5',
      'M -24 -97.5 L 25 -97.5',
      'M -24 -55 L 20 -55',
      'M -24 -12.5 L 25 -12.5',
    ],
    dots: [[-24, -97.5], [-24, -55], [-24, -12.5]],
    centerBoundsX: [-24, 25],
    centerBoundsY: [-97.5, -12.5],
  },
  F: {
    paths: ['M -24 -97.5 L -24 -12.5', 'M -24 -97.5 L 25 -97.5', 'M -24 -55 L 20 -55'],
    dots: [[-24, -97.5], [-24, -55]],
    centerBoundsX: [-24, 25],
    centerBoundsY: [-97.5, -12.5],
  },
  G: {
    paths: ['M 25 -80 C 14 -103 -27.5 -103 -27.5 -55 C -27.5 -7 16 -7 27 -29 L 27 -53 L 5 -53'],
    dots: [[25, -80]],
    centerBoundsX: [-27.5, 27],
    centerBoundsY: [-97.5, -12.5],
  },
  H: {
    paths: ['M -26 -97.5 L -26 -12.5', 'M 26 -97.5 L 26 -12.5', 'M -26 -55 L 26 -55'],
    dots: [[-26, -97.5], [26, -97.5], [-26, -55]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-97.5, -12.5],
  },
  I: {
    paths: ['M 0 -97.5 L 0 -12.5'],
    dots: [[0, -97.5]],
    centerBoundsX: [0, 0],
    centerBoundsY: [-97.5, -12.5],
  },
  J: {
    paths: ['M 17 -97.5 L 17 -37 C 17 -8 -22 -8 -22 -35'],
    dots: [[17, -97.5]],
    centerBoundsX: [-22, 17],
    centerBoundsY: [-97.5, -12.5],
  },
  K: {
    paths: ['M -24 -97.5 L -24 -12.5', 'M 25 -97.5 L -16 -55 L 26 -12.5'],
    dots: [[-24, -97.5], [25, -97.5]],
    centerBoundsX: [-24, 26],
    centerBoundsY: [-97.5, -12.5],
  },
  L: {
    paths: ['M -24 -97.5 L -24 -12.5 L 25 -12.5'],
    dots: [[-24, -97.5]],
    centerBoundsX: [-24, 25],
    centerBoundsY: [-97.5, -12.5],
  },
  M: {
    paths: ['M -47 -12.5 L -47 -97.5 L 0 -26 L 47 -97.5 L 47 -12.5'],
    dots: [[-47, -97.5]],
    centerBoundsX: [-47, 47],
    centerBoundsY: [-97.5, -12.5],
  },
  N: {
    paths: ['M -26 -12.5 L -26 -97.5 L 26 -12.5 L 26 -97.5'],
    dots: [[-26, -97.5]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-97.5, -12.5],
  },
  O: {
    paths: ['M 27.5 -55 A 27.5 42.5 0 1 0 -27.5 -55 A 27.5 42.5 0 1 0 27.5 -55 Z'],
    dots: [[20.4, -83.4]],
    centerBoundsX: [-27.5, 27.5],
    centerBoundsY: [-97.5, -12.5],
  },
  P: {
    paths: ['M -24 -12.5 L -24 -97.5 L 4 -97.5 C 29 -97.5 29 -51 4 -51 L -24 -51'],
    dots: [[-24, -97.5]],
    centerBoundsX: [-24, 27],
    centerBoundsY: [-97.5, -12.5],
  },
  Q: {
    paths: [
      'M 26.5 -55 A 26.5 42.5 0 1 0 -26.5 -55 A 26.5 42.5 0 1 0 26.5 -55 Z',
      'M 6 -29 L 27.5 -10',
    ],
    dots: [[19.7, -83.4], [6, -29]],
    centerBoundsX: [-26.5, 27.5],
    centerBoundsY: [-97.5, -10],
  },
  R: {
    paths: [
      'M -24 -12.5 L -24 -97.5 L 4 -97.5 C 28 -97.5 28 -52 4 -52 L -24 -52',
      'M -1 -52 L 26 -12.5',
    ],
    dots: [[-24, -97.5]],
    centerBoundsX: [-24, 26],
    centerBoundsY: [-97.5, -12.5],
  },
  S: {
    paths: ['M 23 -84 C 14 -101 -25 -100 -25 -77 C -25 -56 26 -54 26 -32 C 26 -9 -17 -8 -26 -26'],
    dots: [[23, -84]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-97.5, -12.5],
  },
  T: {
    paths: ['M -27.5 -97.5 L 27.5 -97.5', 'M 0 -97.5 L 0 -12.5'],
    dots: [[-27.5, -97.5], [0, -97.5]],
    centerBoundsX: [-27.5, 27.5],
    centerBoundsY: [-97.5, -12.5],
  },
  U: {
    paths: ['M -26 -97.5 L -26 -38 C -26 -8 26 -8 26 -38 L 26 -97.5'],
    dots: [[-26, -97.5]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-97.5, -12.5],
  },
  V: {
    paths: ['M -27.5 -97.5 L 0 -12.5 L 27.5 -97.5'],
    dots: [[-27.5, -97.5]],
    centerBoundsX: [-27.5, 27.5],
    centerBoundsY: [-97.5, -12.5],
  },
  W: {
    paths: ['M -47.5 -97.5 L -25 -12.5 L 0 -86 L 25 -12.5 L 47.5 -97.5'],
    dots: [[-47.5, -97.5]],
    centerBoundsX: [-47.5, 47.5],
    centerBoundsY: [-97.5, -12.5],
  },
  X: {
    paths: ['M -26 -97.5 L 26 -12.5', 'M 26 -97.5 L -26 -12.5'],
    dots: [[-26, -97.5], [26, -97.5]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-97.5, -12.5],
  },
  Y: {
    paths: ['M -27 -97.5 L 0 -52 L 27 -97.5', 'M 0 -52 L 0 -12.5'],
    dots: [[-27, -97.5], [0, -52]],
    centerBoundsX: [-27, 27],
    centerBoundsY: [-97.5, -12.5],
  },
  Z: {
    paths: ['M -26 -97.5 L 26 -97.5 L -26 -12.5 L 26 -12.5'],
    dots: [[-26, -97.5]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-97.5, -12.5],
  },

  // ── Lowercase a–z (outer x-height 86, wide round bowls ~80×86) ────────────
  a: {
    paths: [
      'M 25.5 -58 C 15 -78 -26.5 -78 -26.5 -43 C -26.5 -8 15 -8 25.5 -28',
      'M 25.5 -73.5 L 25.5 -12.5',
    ],
    dots: [[21.5, -60]],
    centerBoundsX: [-26.5, 25.5],
    centerBoundsY: [-73.5, -12.5],
  },
  b: {
    paths: [
      'M -25.5 -97.5 L -25.5 -12.5',
      'M -25.5 -58 C -15 -78 26.5 -78 26.5 -43 C 26.5 -8 -15 -8 -25.5 -28',
    ],
    dots: [[-25.5, -97.5]],
    centerBoundsX: [-25.5, 26.5],
    centerBoundsY: [-97.5, -12.5],
  },
  c: {
    paths: ['M 25.5 -60 C 14 -79 -26.5 -78 -26.5 -43 C -26.5 -8 14 -7 25.5 -26'],
    dots: [[25.5, -60]],
    centerBoundsX: [-26.5, 25.5],
    centerBoundsY: [-73.5, -12.5],
  },
  d: {
    paths: [
      'M 25.5 -58 C 15 -78 -26.5 -78 -26.5 -43 C -26.5 -8 15 -8 25.5 -28',
      'M 25.5 -97.5 L 25.5 -12.5',
    ],
    dots: [[21.5, -60]],
    centerBoundsX: [-26.5, 25.5],
    centerBoundsY: [-97.5, -12.5],
  },
  e: {
    paths: ['M -25.5 -44 L 26.5 -44 C 26.5 -78 -27 -79 -27 -43 C -27 -8 15 -7 24.5 -23'],
    dots: [[-21.5, -44]],
    centerBoundsX: [-27, 26.5],
    centerBoundsY: [-73.5, -12.5],
  },
  f: {
    paths: ['M 10.5 -94.5 C 3 -100 -2 -98 -2 -86 L -2 -12.5', 'M -10.5 -72 L 10 -72'],
    dots: [[10.5, -94.5], [-10.5, -72]],
    centerBoundsX: [-10.5, 10.5],
    centerBoundsY: [-97.5, -12.5],
  },
  g: {
    paths: [
      'M 25.5 -58 C 15 -78 -26.5 -78 -26.5 -43 C -26.5 -8 15 -8 25.5 -28',
      'M 25.5 -73.5 L 25.5 11 C 25.5 35 -15 35 -24 21',
    ],
    dots: [[21.5, -60]],
    centerBoundsX: [-26.5, 25.5],
    centerBoundsY: [-73.5, 31.5],
  },
  h: {
    paths: ['M -25 -97.5 L -25 -12.5', 'M -25 -53 C -20 -77 25 -79 25 -53 L 25 -12.5'],
    dots: [[-25, -97.5]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-97.5, -12.5],
  },
  i: {
    paths: ['M 0 -73.5 L 0 -12.5'],
    dots: [[0, -73.5], [0, -101]],
    tittle: [0, -101],
    centerBoundsX: [0, 0],
    centerBoundsY: [-101, -12.5],
  },
  j: {
    paths: ['M 5 -73.5 L 5 12 C 5 34 -10 34 -10.5 23'],
    dots: [[5, -73.5], [5, -101]],
    tittle: [5, -101],
    centerBoundsX: [-10.5, 5],
    centerBoundsY: [-101, 31.5],
  },
  k: {
    paths: ['M -24 -97.5 L -24 -12.5', 'M 24 -73.5 L -16 -43 L 25 -12.5'],
    dots: [[-24, -97.5], [24, -73.5]],
    centerBoundsX: [-24, 25],
    centerBoundsY: [-97.5, -12.5],
  },
  l: {
    paths: ['M 0 -97.5 L 0 -12.5'],
    dots: [[0, -97.5]],
    centerBoundsX: [0, 0],
    centerBoundsY: [-97.5, -12.5],
  },
  m: {
    paths: [
      'M -47 -73.5 L -47 -12.5',
      'M -47 -53 C -42 -77 0 -77 0 -53 L 0 -12.5',
      'M 0 -53 C 5 -77 47 -77 47 -53 L 47 -12.5',
    ],
    dots: [[-47, -73.5]],
    centerBoundsX: [-47, 47],
    centerBoundsY: [-73.5, -12.5],
  },
  n: {
    paths: ['M -25 -73.5 L -25 -12.5', 'M -25 -53 C -20 -77 25 -79 25 -53 L 25 -12.5'],
    dots: [[-25, -73.5]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-73.5, -12.5],
  },
  o: {
    paths: ['M 27 -43 A 27 30.5 0 1 0 -27 -43 A 27 30.5 0 1 0 27 -43 Z'],
    dots: [[21.3, -61.8]],
    centerBoundsX: [-27, 27],
    centerBoundsY: [-73.5, -12.5],
  },
  p: {
    paths: [
      'M -25.5 -73.5 L -25.5 31.5',
      'M -25.5 -58 C -15 -78 26.5 -78 26.5 -43 C 26.5 -8 -15 -8 -25.5 -28',
    ],
    dots: [[-25.5, -73.5]],
    centerBoundsX: [-25.5, 26.5],
    centerBoundsY: [-73.5, 31.5],
  },
  q: {
    paths: [
      'M 18 -58 C 8 -78 -27 -78 -27 -43 C -27 -8 8 -8 18 -28',
      'M 18 -73.5 L 18 31.5 L 27.5 20',
    ],
    dots: [[14, -60]],
    centerBoundsX: [-27, 27.5],
    centerBoundsY: [-73.5, 31.5],
  },
  r: {
    paths: ['M -14 -73.5 L -14 -12.5', 'M -14 -53 C -9 -76 7 -77 16 -67'],
    dots: [[-14, -73.5]],
    centerBoundsX: [-14, 16],
    centerBoundsY: [-73.5, -12.5],
  },
  s: {
    paths: ['M 22 -63 C 14 -77 -23 -76 -23 -59 C -23 -43 24 -42 24 -26 C 24 -9 -16 -8 -24 -22'],
    dots: [[22, -63]],
    centerBoundsX: [-24, 24],
    centerBoundsY: [-73.5, -12.5],
  },
  t: {
    paths: ['M 0 -88.5 L 0 -12.5', 'M -10.5 -72 L 10.5 -72'],
    dots: [[0, -88.5], [-10.5, -72]],
    centerBoundsX: [-10.5, 10.5],
    centerBoundsY: [-88.5, -12.5],
  },
  u: {
    paths: ['M -25 -73.5 L -25 -34 C -25 -9 20 -9 25 -34', 'M 25 -73.5 L 25 -12.5'],
    dots: [[-25, -73.5]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-73.5, -12.5],
  },
  v: {
    paths: ['M -26 -73.5 L 0 -12.5 L 26 -73.5'],
    dots: [[-26, -73.5]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-73.5, -12.5],
  },
  w: {
    paths: ['M -47 -73.5 L -24 -12.5 L 0 -66 L 24 -12.5 L 47 -73.5'],
    dots: [[-47, -73.5]],
    centerBoundsX: [-47, 47],
    centerBoundsY: [-73.5, -12.5],
  },
  x: {
    paths: ['M -25 -73.5 L 25 -12.5', 'M 25 -73.5 L -25 -12.5'],
    dots: [[-25, -73.5], [25, -73.5]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-73.5, -12.5],
  },
  y: {
    paths: ['M -25 -73.5 L 0 -22', 'M 25 -73.5 L -14 31.5'],
    dots: [[-25, -73.5], [25, -73.5]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-73.5, 31.5],
  },
  z: {
    paths: ['M -25 -73.5 L 25 -73.5 L -25 -12.5 L 25 -12.5'],
    dots: [[-25, -73.5]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-73.5, -12.5],
  },

  // ── Digits 0–9 (outer height 110, wide sturdy forms) ──────────────────────
  0: {
    paths: ['M 25 -55 A 25 42.5 0 1 0 -25 -55 A 25 42.5 0 1 0 25 -55 Z'],
    dots: [[18.6, -83.4]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-97.5, -12.5],
  },
  1: {
    paths: ['M 0 -97.5 L 0 -12.5'],
    dots: [[0, -97.5]],
    centerBoundsX: [0, 0],
    centerBoundsY: [-97.5, -12.5],
  },
  2: {
    paths: ['M -24 -77 C -20 -101 25 -101 25 -76 C 25 -56 -13 -27 -26 -12.5 L 26 -12.5'],
    dots: [[-24, -77]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-97.5, -12.5],
  },
  3: {
    paths: [
      'M -23 -83 C -14 -101 24 -99 24 -77 C 24 -61 5 -56 -9 -56 C 7 -56 26 -49 26 -30 C 26 -9 -15 -9 -25 -25',
    ],
    dots: [[-23, -83]],
    centerBoundsX: [-25, 26],
    centerBoundsY: [-97.5, -12.5],
  },
  4: {
    paths: ['M -24 -97.5 L -24 -49 L 23 -49', 'M 23 -97.5 L 23 -12.5'],
    dots: [[-24, -97.5], [23, -97.5]],
    centerBoundsX: [-24, 23],
    centerBoundsY: [-97.5, -12.5],
  },
  5: {
    paths: ['M 24 -97.5 L -23 -97.5 L -23 -58 C -4 -67 26 -58 26 -36 C 26 -10 -15 -9 -25 -25'],
    dots: [[-23, -97.5]],
    centerBoundsX: [-25, 26],
    centerBoundsY: [-97.5, -12.5],
  },
  6: {
    paths: ['M 18 -96 C -17 -85 -26 -57 -26 -36 C -26 -9 26 -9 26 -36 C 26 -60 -19 -60 -25 -38'],
    dots: [[18, -96]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-97.5, -12.5],
  },
  7: {
    paths: ['M -26 -97.5 L 26 -97.5 L -13 -12.5'],
    dots: [[-26, -97.5]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-97.5, -12.5],
  },
  8: {
    paths: [
      'M 0 -58.5 A 22 19.5 0 1 1 0 -97.5 A 22 19.5 0 1 1 0 -58.5 Z',
      'M 0 -58.5 A 26.5 23 0 1 1 0 -12.5 A 26.5 23 0 1 1 0 -58.5 Z',
    ],
    dots: [[18, -89.2]],
    centerBoundsX: [-26.5, 26.5],
    centerBoundsY: [-97.5, -12.5],
  },
  9: {
    paths: [
      'M 25 -72 C 15 -99 -26 -99 -26 -70 C -26 -42 15 -42 25 -60',
      'M 25 -97.5 L 25 -12.5',
    ],
    dots: [[21, -77]],
    centerBoundsX: [-26, 25],
    centerBoundsY: [-97.5, -12.5],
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
  // Thin crisp outline border (0.9 pt floor) so ~75% of the tube stays open for a pencil line.
  const outlineIn = Math.max(0.9 / 72, TUBE_OUTLINE_MULT * xHeightIn);
  const innerWidthIn = Math.max(outerWidthIn * 0.55, outerWidthIn - 2 * outlineIn);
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
