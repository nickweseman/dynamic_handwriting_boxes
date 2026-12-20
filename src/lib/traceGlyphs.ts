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
 *   - Cap/Asc:   y = -160  (centerline y = -147.5; = tall box height 1.6 H, Nick 2026-12-20).
 *                Capitals/digits are authored at -110 (centerline -97.5) and stretched in code.
 *   - t / f:     full cap/ascender height; crossbar centerline on the x-height line (-73.5)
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
/** Small optical overhang allowed past a Trace-row column (no boxes are drawn on Trace rows). */
export const TRACE_OVERHANG_MULT = 0.12;
/** Start-dot radius as a fraction of the inner white channel width (0.43 → 86% of channel). */
export const START_DOT_CHANNEL_RATIO = 0.43;

/** Fallback font sizing for punctuation / unlisted characters (hollow Andika Bold). */
export const OUTLINE_TRACE_FONT_MULT = 1.45;
export const OUTLINE_STROKE_MULT = 0.028;

const RAW_GLYPHS: Record<string, VectorGlyph> = {
  // ── Uppercase A–Z (outer height 110, default outer width ~78–80) ──────────
  A: {
    paths: ['M 0 -97.5 L -33 -12.5', 'M 0 -97.5 L 33 -12.5', 'M -21 -39 L 21 -39'],
    dots: [[0, -97.5], [-21, -39]],
    centerBoundsX: [-33, 33],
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
    paths: ['M 29 -80 C 16 -104 -32 -104 -32 -55 C -32 -6 18 -6 31 -29 L 31 -53 L 2 -53'],
    dots: [[29, -80]],
    centerBoundsX: [-32, 31],
    centerBoundsY: [-97.5, -12.5],
  },
  H: {
    paths: ['M -26 -97.5 L -26 -12.5', 'M 26 -97.5 L 26 -12.5', 'M -26 -55 L 26 -55'],
    dots: [[-26, -97.5], [26, -97.5], [-26, -55]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-97.5, -12.5],
  },
  I: {
    // Top and bottom bars (Nick, 2026-12-20): stem first, then top bar, then bottom bar.
    paths: ['M 0 -97.5 L 0 -12.5', 'M -27 -97.5 L 27 -97.5', 'M -27 -12.5 L 27 -12.5'],
    dots: [[0, -97.5], [-27, -97.5], [-27, -12.5]],
    centerBoundsX: [-27, 27],
    centerBoundsY: [-97.5, -12.5],
  },
  J: {
    paths: ['M 22 -97.5 L 22 -37 C 22 -7 -28 -7 -28 -35'],
    dots: [[22, -97.5]],
    centerBoundsX: [-28, 22],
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
      'M -25.5 -147.5 L -25.5 -12.5',
      // Bowl lowered (Nick, 2026-12-20): longer stem above the loop.
      'M -25.5 -52 C -15 -71 26.5 -71 26.5 -40 C 26.5 -8 -15 -8 -25.5 -27',
    ],
    dots: [[-25.5, -147.5]],
    centerBoundsX: [-25.5, 26.5],
    centerBoundsY: [-147.5, -12.5],
  },
  c: {
    paths: ['M 25.5 -60 C 14 -79 -26.5 -78 -26.5 -43 C -26.5 -8 14 -7 25.5 -26'],
    dots: [[25.5, -60]],
    centerBoundsX: [-26.5, 25.5],
    centerBoundsY: [-73.5, -12.5],
  },
  d: {
    paths: [
      // Bowl lowered (Nick, 2026-12-20): longer stem above the loop.
      'M 25.5 -52 C 15 -71 -26.5 -71 -26.5 -40 C -26.5 -8 15 -8 25.5 -27',
      'M 25.5 -147.5 L 25.5 -12.5',
    ],
    dots: [[21.5, -57]],
    centerBoundsX: [-26.5, 25.5],
    centerBoundsY: [-147.5, -12.5],
  },
  e: {
    paths: ['M -25.5 -44 L 26.5 -44 C 26.5 -78 -27 -79 -27 -43 C -27 -8 15 -7 24.5 -23'],
    dots: [[-21.5, -44]],
    centerBoundsX: [-27, 26.5],
    centerBoundsY: [-73.5, -12.5],
  },
  f: {
    // Widened again (Nick, 2026-12-20: "t and f are still too narrow").
    // Taller too: hook apex at full tall height, longer straight stem above the x-height bar.
    paths: ['M 27 -142 C 20 -149 -4 -151 -4 -138 L -4 -12.5', 'M -29 -73.5 L 22 -73.5'],
    dots: [[27, -142], [-29, -73.5]],
    centerBoundsX: [-29, 27],
    centerBoundsY: [-147.5, -12.5],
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
    paths: ['M -25 -147.5 L -25 -12.5', 'M -25 -53 C -20 -77 25 -79 25 -53 L 25 -12.5'],
    dots: [[-25, -147.5]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-147.5, -12.5],
  },
  i: {
    paths: ['M 0 -73.5 L 0 -12.5'],
    dots: [[0, -73.5], [0, -101]],
    tittle: [0, -101],
    centerBoundsX: [0, 0],
    centerBoundsY: [-101, -12.5],
  },
  j: {
    paths: ['M 13 -73.5 L 13 10 C 13 36 -25 36 -25 19'],
    dots: [[13, -73.5], [13, -101]],
    tittle: [13, -101],
    centerBoundsX: [-25, 13],
    centerBoundsY: [-101, 31.5],
  },
  k: {
    paths: ['M -24 -147.5 L -24 -12.5', 'M 24 -73.5 L -16 -43 L 25 -12.5'],
    dots: [[-24, -147.5], [24, -73.5]],
    centerBoundsX: [-24, 25],
    centerBoundsY: [-147.5, -12.5],
  },
  l: {
    paths: ['M 0 -147.5 L 0 -12.5'],
    dots: [[0, -147.5]],
    centerBoundsX: [0, 0],
    centerBoundsY: [-147.5, -12.5],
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
      'M 25.5 -58 C 15 -78 -26.5 -78 -26.5 -43 C -26.5 -8 15 -8 25.5 -28',
      'M 25.5 -73.5 L 25.5 31.5',
    ],
    dots: [[21.5, -60]],
    centerBoundsX: [-26.5, 25.5],
    centerBoundsY: [-73.5, 31.5],
  },
  r: {
    paths: ['M -19 -73.5 L -19 -12.5', 'M -19 -53 C -13 -77 10 -78 21 -66'],
    dots: [[-19, -73.5]],
    centerBoundsX: [-19, 21],
    centerBoundsY: [-73.5, -12.5],
  },
  s: {
    paths: ['M 22 -63 C 14 -77 -23 -76 -23 -59 C -23 -43 24 -42 24 -26 C 24 -9 -16 -8 -24 -22'],
    dots: [[22, -63]],
    centerBoundsX: [-24, 24],
    centerBoundsY: [-73.5, -12.5],
  },
  t: {
    // Widened crossbar (Nick, 2026-12-20).
    // Stem now full tall height like l (Nick: more length above the bar); bar on the x-height line.
    paths: ['M 0 -147.5 L 0 -12.5', 'M -27 -73.5 L 27 -73.5'],
    dots: [[0, -147.5], [-27, -73.5]],
    centerBoundsX: [-27, 27],
    centerBoundsY: [-147.5, -12.5],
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

/**
 * Tall trace letters reach the full tall-box height, 1.6 × H (Nick, 2026-12-20). Capitals and
 * digits are drawn above at 1.10 × H and stretched vertically here (baseline fixed); lowercase
 * ascenders (b d f h k l t) are written directly at the full height above.
 */
export const TALL_CENTER_TOP = -147.5;
const OLD_CAP_CENTER_TOP = -97.5;
const BASE_CENTER = -12.5;
const TALL_STRETCH = (TALL_CENTER_TOP - BASE_CENTER) / (OLD_CAP_CENTER_TOP - BASE_CENTER);
const stretchY = (y: number) => BASE_CENTER + (y - BASE_CENTER) * TALL_STRETCH;
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Stretch an M/L/C/A/Z path vertically (arcs: ry scaled, axis rotation is always 0 here). */
function stretchPath(d: string): string {
  const tokens = d.trim().split(/\s+/);
  const out: string[] = [];
  let i = 0;
  while (i < tokens.length) {
    const cmd = tokens[i++];
    out.push(cmd);
    const pairs = (n: number) => {
      for (let k = 0; k < n; k++) {
        out.push(tokens[i++], String(r2(stretchY(Number(tokens[i++])))));
      }
    };
    if (cmd === 'M' || cmd === 'L') pairs(1);
    else if (cmd === 'C') pairs(3);
    else if (cmd === 'A') {
      const [rx, ry, rot, laf, sf] = tokens.slice(i, i + 5);
      i += 5;
      out.push(rx, String(r2(Number(ry) * TALL_STRETCH)), rot, laf, sf);
      pairs(1);
    } else if (cmd !== 'Z') throw new Error('stretchPath: unsupported command ' + cmd);
  }
  return out.join(' ');
}

function stretchGlyph(g: VectorGlyph): VectorGlyph {
  const pt = ([x, y]: readonly [number, number]) => [x, r2(stretchY(y))] as const;
  return {
    paths: g.paths.map(stretchPath),
    dots: g.dots.map(pt),
    tittle: g.tittle ? pt(g.tittle) : undefined,
    centerBoundsX: g.centerBoundsX,
    centerBoundsY: [r2(stretchY(g.centerBoundsY[0])), r2(stretchY(g.centerBoundsY[1]))],
  };
}

export const VECTOR_GLYPHS: Record<string, VectorGlyph> = Object.fromEntries(
  Object.entries(RAW_GLYPHS).map(([ch, g]) => [ch, /[A-Z0-9]/.test(ch) ? stretchGlyph(g) : g]),
);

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
  const roomIn = Math.max(0.05, boxWidthIn + 2 * TRACE_OVERHANG_MULT * xHeightIn);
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

/** Outer cap/ascender height of the vector trace glyphs, × H. */
export const TRACE_CAP_HEIGHT_MULT = 1.6;
/** Outer x-height of the vector trace glyphs, × H. */
export const TRACE_X_HEIGHT_MULT = 0.86;
/** Box-row heights (layout engine): tall boxes reach 1.6 × H, x-height boxes 1.0 × H. */
const BOX_TALL_MULT = 1.6;
const BOX_X_HEIGHT_MULT = 1.0;

/**
 * Top and middle guide-line heights above the baseline (inches) for one row (Nick, 2026-12-20).
 * Trace rows follow the trace letters (cap line, x-height line); Copy / Boxes rows follow the box
 * tops (tall box top, x-height box top), so each line is where the child's letters reach.
 */
export function guideLineHeightsIn(mode: 'trace' | 'copy' | 'boxes', xHeightIn: number) {
  if (mode === 'trace') {
    return { topIn: TRACE_CAP_HEIGHT_MULT * xHeightIn, midIn: TRACE_X_HEIGHT_MULT * xHeightIn };
  }
  return { topIn: BOX_TALL_MULT * xHeightIn, midIn: BOX_X_HEIGHT_MULT * xHeightIn };
}

/**
 * Copy-row model letters (Nick, 2026-12-20: model words must line up with the boxes).
 * Each letter is the same vector glyph as the trace letters, drawn as a solid stroke and centred
 * over its own box, so the model word matches the boxes letter for letter.
 */
/** Model glyph size relative to the trace glyph (× modelFontScale). Tall letters ≈ 0.85 H at 100% (fits the model zone). */
export const MODEL_GLYPH_SCALE = 0.55;
/** Solid model stroke width in glyph units (scales with the glyph). */
export const MODEL_STROKE_UNITS = 13;
/** Model letters may use at most this fraction of their box width. */
const MODEL_MAX_BOX_FRACTION = 0.92;

export interface ModelGlyphGeometry {
  glyph?: VectorGlyph;
  unitToIn: number;
  scaleX: number;
  originXIn: number;
  baselineYIn: number;
  strokeWidthIn: number;
  tittle?: { xIn: number; yIn: number; rIn: number };
  inkLeftIn: number;
  inkRightIn: number;
  /** Fallback Andika Bold size for punctuation / unlisted characters. */
  fontSizeIn: number;
}

export function modelGlyphGeometry(
  char: string,
  boxXIn: number,
  boxWidthIn: number,
  baselineYIn: number,
  xHeightIn: number,
  modelFontScale: number,
): ModelGlyphGeometry {
  const s = MODEL_GLYPH_SCALE * modelFontScale;
  const unitToIn = (xHeightIn * s) / GLYPH_UNITS_PER_H;
  const centerX = boxXIn + boxWidthIn / 2;
  const strokeWidthIn = MODEL_STROKE_UNITS * unitToIn;
  // Andika's cap height is ~0.66 em, so this font size matches the vector cap height.
  const fontSizeIn = (TRACE_CAP_HEIGHT_MULT * xHeightIn * s) / 0.66;
  const glyph = VECTOR_GLYPHS[char];
  if (!glyph) {
    return {
      unitToIn,
      scaleX: 1,
      originXIn: centerX,
      baselineYIn,
      strokeWidthIn,
      inkLeftIn: boxXIn,
      inkRightIn: boxXIn + boxWidthIn,
      fontSizeIn,
    };
  }
  const [cMinX, cMaxX] = glyph.centerBoundsX;
  const spanIn = (cMaxX - cMinX + MODEL_STROKE_UNITS) * unitToIn;
  const scaleX = Math.min(1, (MODEL_MAX_BOX_FRACTION * boxWidthIn) / spanIn);
  const originXIn = centerX - ((cMinX + cMaxX) / 2) * unitToIn * scaleX;
  // Glyph paths sit 12.5 units inside the outer tube; the solid stroke is thinner, so shift the
  // model letter down so its ink still rests on the model baseline.
  const dropIn = (TUBE_HALF_WIDTH_UNITS - MODEL_STROKE_UNITS / 2) * unitToIn;
  const half = (MODEL_STROKE_UNITS / 2) * unitToIn * scaleX;
  return {
    glyph,
    unitToIn,
    scaleX,
    originXIn,
    baselineYIn: baselineYIn + dropIn,
    strokeWidthIn,
    tittle: glyph.tittle
      ? {
          xIn: originXIn + glyph.tittle[0] * unitToIn * scaleX,
          yIn: baselineYIn + dropIn + glyph.tittle[1] * unitToIn,
          rIn: strokeWidthIn * 0.75,
        }
      : undefined,
    inkLeftIn: originXIn + cMinX * unitToIn * scaleX - half,
    inkRightIn: originXIn + cMaxX * unitToIn * scaleX + half,
    fontSizeIn,
  };
}
