/**
 * Custom rounded-tube outline trace letters + start dots (Nick's hand-drawn style, 2026-12-19;
 * updated 2026-12-20 for exact 50% midline between top and bottom, and wider capital N).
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
 * Proportions (50% midline: lowercase x-height is exactly halfway between baseline and top):
 *   - Tube outer width: 20 units (R = 10; roomy pencil-friendly channel)
 *   - Thin crisp outline (0.9 pt floor) so ~75% of the tube is open white tracing channel
 *   - Baseline:  y = 0     (centerline y = -10)
 *   - X-height:  y = -70   (centerline y = -60; exact 50% of cap height 140; lowercase o ~72×70)
 *   - Cap/Asc:   y = -140  (centerline y = -130; capitals ~84–88×140, N ~108×140, M/W ~124×140)
 *   - t / f:     full ascender height (centerline -130), crossbar at -65 (right on the midline)
 *   - Descender: y = +48   (centerline y = +38)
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
/** Outer tube width in normalized units (0.20 × H — roomy enough to fit a pencil line inside). */
export const TUBE_OUTER_WIDTH_UNITS = 20;
/** Half of outer tube width (outer ink extends this far from centerline). */
export const TUBE_HALF_WIDTH_UNITS = TUBE_OUTER_WIDTH_UNITS / 2;
/** Outline border thickness as a multiple of H (with a 0.9 pt print floor in TraceGlyph). */
export const TUBE_OUTLINE_MULT = 0.022;
/** Small optical overhang allowed past a Trace-row column (no boxes are drawn on Trace rows). */
export const TRACE_OVERHANG_MULT = 0.12;
/** Start-dot radius as a fraction of the inner white channel width (0.43 → 86% of channel). */
export const START_DOT_CHANNEL_RATIO = 0.43;

/** Fallback font sizing for punctuation / unlisted characters (hollow Andika Bold). */
export const OUTLINE_TRACE_FONT_MULT = 1.45;
export const OUTLINE_STROKE_MULT = 0.028;

export const VECTOR_GLYPHS: Record<string, VectorGlyph> = {
  // ── Uppercase A–Z (outer height 140, midline at -70, default outer width ~82–88) ──
  A: {
    paths: ['M 0 -130 L -36 -10', 'M 0 -130 L 36 -10', 'M -23 -48 L 23 -48'],
    dots: [[0, -130], [-23, -48]],
    centerBoundsX: [-36, 36],
    centerBoundsY: [-130, -10],
  },
  B: {
    paths: [
      'M -30 -130 L -30 -10',
      'M -30 -130 L 4 -130 C 33 -130 33 -70 4 -70 L -30 -70',
      'M -30 -70 L 8 -70 C 37 -70 37 -10 8 -10 L -30 -10',
    ],
    dots: [[-30, -130]],
    centerBoundsX: [-30, 32],
    centerBoundsY: [-130, -10],
  },
  C: {
    paths: ['M 31 -107 C 18 -137 -33 -137 -33 -70 C -33 -3 18 -3 31 -33'],
    dots: [[31, -107]],
    centerBoundsX: [-33, 31],
    centerBoundsY: [-130, -10],
  },
  D: {
    paths: ['M -30 -130 L -30 -10 L -2 -10 C 39 -10 39 -130 -2 -130 Z'],
    dots: [[-30, -130]],
    centerBoundsX: [-30, 32],
    centerBoundsY: [-130, -10],
  },
  E: {
    paths: [
      'M -29 -130 L -29 -10',
      'M -29 -130 L 31 -130',
      'M -29 -70 L 25 -70',
      'M -29 -10 L 31 -10',
    ],
    dots: [[-29, -130], [-29, -70], [-29, -10]],
    centerBoundsX: [-29, 31],
    centerBoundsY: [-130, -10],
  },
  F: {
    paths: ['M -29 -130 L -29 -10', 'M -29 -130 L 31 -130', 'M -29 -70 L 25 -70'],
    dots: [[-29, -130], [-29, -70]],
    centerBoundsX: [-29, 31],
    centerBoundsY: [-130, -10],
  },
  G: {
    paths: ['M 34 -107 C 19 -138 -36 -138 -36 -70 C -36 -2 21 -2 35 -33 L 35 -68 L 4 -68'],
    dots: [[34, -107]],
    centerBoundsX: [-36, 35],
    centerBoundsY: [-130, -10],
  },
  H: {
    paths: ['M -32 -130 L -32 -10', 'M 32 -130 L 32 -10', 'M -32 -70 L 32 -70'],
    dots: [[-32, -130], [32, -130], [-32, -70]],
    centerBoundsX: [-32, 32],
    centerBoundsY: [-130, -10],
  },
  I: {
    // Top and bottom bars (Nick, 2026-12-20): stem first, then top bar, then bottom bar.
    paths: ['M 0 -130 L 0 -10', 'M -29 -130 L 29 -130', 'M -29 -10 L 29 -10'],
    dots: [[0, -130], [-29, -130], [-29, -10]],
    centerBoundsX: [-29, 29],
    centerBoundsY: [-130, -10],
  },
  J: {
    paths: ['M 26 -130 L 26 -44 C 26 -2 -32 -2 -32 -42'],
    dots: [[26, -130]],
    centerBoundsX: [-32, 26],
    centerBoundsY: [-130, -10],
  },
  K: {
    paths: ['M -29 -130 L -29 -10', 'M 31 -130 L -19 -70 L 32 -10'],
    dots: [[-29, -130], [31, -130]],
    centerBoundsX: [-29, 32],
    centerBoundsY: [-130, -10],
  },
  L: {
    paths: ['M -29 -130 L -29 -10 L 30 -10'],
    dots: [[-29, -130]],
    centerBoundsX: [-29, 30],
    centerBoundsY: [-130, -10],
  },
  M: {
    paths: ['M -52 -10 L -52 -130 L 0 -30 L 52 -130 L 52 -10'],
    dots: [[-52, -130]],
    centerBoundsX: [-52, 52],
    centerBoundsY: [-130, -10],
  },
  N: {
    // Widened (Nick, 2026-12-20: similar to W, not quite as wide — outer 108 vs W's 124).
    paths: ['M -44 -10 L -44 -130 L 44 -10 L 44 -130'],
    dots: [[-44, -130]],
    centerBoundsX: [-44, 44],
    centerBoundsY: [-130, -10],
  },
  O: {
    paths: ['M 34 -70 A 34 60 0 1 0 -34 -70 A 34 60 0 1 0 34 -70 Z'],
    dots: [[24.0, -112.4]],
    centerBoundsX: [-34, 34],
    centerBoundsY: [-130, -10],
  },
  P: {
    paths: ['M -29 -10 L -29 -130 L 6 -130 C 37 -130 37 -66 6 -66 L -29 -66'],
    dots: [[-29, -130]],
    centerBoundsX: [-29, 32],
    centerBoundsY: [-130, -10],
  },
  Q: {
    paths: [
      'M 33 -70 A 33 60 0 1 0 -33 -70 A 33 60 0 1 0 33 -70 Z',
      'M 8 -34 L 34 -8',
    ],
    dots: [[23.3, -112.4], [8, -34]],
    centerBoundsX: [-33, 34],
    centerBoundsY: [-130, -8],
  },
  R: {
    paths: [
      'M -29 -10 L -29 -130 L 6 -130 C 36 -130 36 -66 6 -66 L -29 -66',
      'M -1 -66 L 31 -10',
    ],
    dots: [[-29, -130]],
    centerBoundsX: [-29, 31],
    centerBoundsY: [-130, -10],
  },
  S: {
    paths: ['M 28 -110 C 17 -136 -31 -134 -31 -101 C -31 -72 32 -68 32 -39 C 32 -4 -21 -3 -31 -29'],
    dots: [[28, -110]],
    centerBoundsX: [-31, 32],
    centerBoundsY: [-130, -10],
  },
  T: {
    paths: ['M -34 -130 L 34 -130', 'M 0 -130 L 0 -10'],
    dots: [[-34, -130], [0, -130]],
    centerBoundsX: [-34, 34],
    centerBoundsY: [-130, -10],
  },
  U: {
    paths: ['M -32 -130 L -32 -46 C -32 -2 32 -2 32 -46 L 32 -130'],
    dots: [[-32, -130]],
    centerBoundsX: [-32, 32],
    centerBoundsY: [-130, -10],
  },
  V: {
    paths: ['M -34 -130 L 0 -10 L 34 -130'],
    dots: [[-34, -130]],
    centerBoundsX: [-34, 34],
    centerBoundsY: [-130, -10],
  },
  W: {
    paths: ['M -52 -130 L -27 -10 L 0 -114 L 27 -10 L 52 -130'],
    dots: [[-52, -130]],
    centerBoundsX: [-52, 52],
    centerBoundsY: [-130, -10],
  },
  X: {
    paths: ['M -32 -130 L 32 -10', 'M 32 -130 L -32 -10'],
    dots: [[-32, -130], [32, -130]],
    centerBoundsX: [-32, 32],
    centerBoundsY: [-130, -10],
  },
  Y: {
    paths: ['M -33 -130 L 0 -68 L 33 -130', 'M 0 -68 L 0 -10'],
    dots: [[-33, -130], [0, -68]],
    centerBoundsX: [-33, 33],
    centerBoundsY: [-130, -10],
  },
  Z: {
    paths: ['M -32 -130 L 32 -130 L -32 -10 L 32 -10'],
    dots: [[-32, -130]],
    centerBoundsX: [-32, 32],
    centerBoundsY: [-130, -10],
  },

  // ── Lowercase a–z (outer x-height 70 = 50% of 140 cap, round bowls ~72×70) ──
  a: {
    paths: [
      'M 25 -47 C 15 -64 -26 -64 -26 -35 C -26 -6 15 -6 25 -23',
      'M 25 -60 L 25 -10',
    ],
    dots: [[21, -49]],
    centerBoundsX: [-26, 25],
    centerBoundsY: [-60, -10],
  },
  b: {
    paths: [
      'M -25 -130 L -25 -10',
      'M -25 -47 C -15 -64 26 -64 26 -35 C 26 -6 -15 -6 -25 -23',
    ],
    dots: [[-25, -130]],
    centerBoundsX: [-25, 26],
    centerBoundsY: [-130, -10],
  },
  c: {
    paths: ['M 25 -49 C 14 -65 -26 -64 -26 -35 C -26 -6 14 -5 25 -21'],
    dots: [[25, -49]],
    centerBoundsX: [-26, 25],
    centerBoundsY: [-60, -10],
  },
  d: {
    paths: [
      'M 25 -47 C 15 -64 -26 -64 -26 -35 C -26 -6 15 -6 25 -23',
      'M 25 -130 L 25 -10',
    ],
    dots: [[21, -49]],
    centerBoundsX: [-26, 25],
    centerBoundsY: [-130, -10],
  },
  e: {
    paths: ['M -25 -36 L 26 -36 C 26 -64 -26 -65 -26 -35 C -26 -6 15 -5 24 -19'],
    dots: [[-21, -36]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-60, -10],
  },
  f: {
    // Full ascender height (-130) with wide bar right at the 50% midline (-65).
    paths: ['M 27 -122 C 20 -132 -4 -134 -4 -116 L -4 -10', 'M -28 -65 L 22 -65'],
    dots: [[27, -122], [-28, -65]],
    centerBoundsX: [-28, 27],
    centerBoundsY: [-130, -10],
  },
  g: {
    paths: [
      'M 25 -47 C 15 -64 -26 -64 -26 -35 C -26 -6 15 -6 25 -23',
      'M 25 -60 L 25 14 C 25 42 -15 42 -24 26',
    ],
    dots: [[21, -49]],
    centerBoundsX: [-26, 25],
    centerBoundsY: [-60, 38],
  },
  h: {
    // Full ascender stem (-130) with arch touching the 50% midline (-60 centerline / -70 outer).
    paths: ['M -25 -130 L -25 -10', 'M -25 -42 C -20 -63 25 -64 25 -42 L 25 -10'],
    dots: [[-25, -130]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-130, -10],
  },
  i: {
    paths: ['M 0 -60 L 0 -10'],
    dots: [[0, -60], [0, -96]],
    tittle: [0, -96],
    centerBoundsX: [0, 0],
    centerBoundsY: [-96, -10],
  },
  j: {
    paths: ['M 12 -60 L 12 13 C 12 42 -24 42 -24 24'],
    dots: [[12, -60], [12, -96]],
    tittle: [12, -96],
    centerBoundsX: [-24, 12],
    centerBoundsY: [-96, 38],
  },
  k: {
    paths: ['M -24 -130 L -24 -10', 'M 24 -60 L -16 -35 L 25 -10'],
    dots: [[-24, -130], [24, -60]],
    centerBoundsX: [-24, 25],
    centerBoundsY: [-130, -10],
  },
  l: {
    paths: ['M 0 -130 L 0 -10'],
    dots: [[0, -130]],
    centerBoundsX: [0, 0],
    centerBoundsY: [-130, -10],
  },
  m: {
    paths: [
      'M -46 -60 L -46 -10',
      'M -46 -43 C -41 -63 0 -63 0 -43 L 0 -10',
      'M 0 -43 C 5 -63 46 -63 46 -43 L 46 -10',
    ],
    dots: [[-46, -60]],
    centerBoundsX: [-46, 46],
    centerBoundsY: [-60, -10],
  },
  n: {
    paths: ['M -25 -60 L -25 -10', 'M -25 -43 C -20 -63 25 -64 25 -43 L 25 -10'],
    dots: [[-25, -60]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-60, -10],
  },
  o: {
    paths: ['M 26 -35 A 26 25 0 1 0 -26 -35 A 26 25 0 1 0 26 -35 Z'],
    dots: [[20.5, -50.4]],
    centerBoundsX: [-26, 26],
    centerBoundsY: [-60, -10],
  },
  p: {
    paths: [
      'M -25 -60 L -25 38',
      'M -25 -47 C -15 -64 26 -64 26 -35 C 26 -6 -15 -6 -25 -23',
    ],
    dots: [[-25, -60]],
    centerBoundsX: [-25, 26],
    centerBoundsY: [-60, 38],
  },
  q: {
    paths: [
      'M 25 -47 C 15 -64 -26 -64 -26 -35 C -26 -6 15 -6 25 -23',
      'M 25 -60 L 25 38',
    ],
    dots: [[21, -49]],
    centerBoundsX: [-26, 25],
    centerBoundsY: [-60, 38],
  },
  r: {
    paths: ['M -18 -60 L -18 -10', 'M -18 -43 C -12 -63 10 -64 20 -54'],
    dots: [[-18, -60]],
    centerBoundsX: [-18, 20],
    centerBoundsY: [-60, -10],
  },
  s: {
    paths: ['M 21 -51 C 14 -63 -22 -62 -22 -48 C -22 -35 23 -34 23 -21 C 23 -7 -16 -6 -23 -18'],
    dots: [[21, -51]],
    centerBoundsX: [-23, 23],
    centerBoundsY: [-60, -10],
  },
  t: {
    // Full ascender height (-130) with wide bar right at the 50% midline (-65).
    paths: ['M 0 -130 L 0 -10', 'M -27 -65 L 27 -65'],
    dots: [[0, -130], [-27, -65]],
    centerBoundsX: [-27, 27],
    centerBoundsY: [-130, -10],
  },
  u: {
    paths: ['M -25 -60 L -25 -27 C -25 -7 20 -7 25 -27', 'M 25 -60 L 25 -10'],
    dots: [[-25, -60]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-60, -10],
  },
  v: {
    paths: ['M -25 -60 L 0 -10 L 25 -60'],
    dots: [[-25, -60]],
    centerBoundsX: [-25, 25],
    centerBoundsY: [-60, -10],
  },
  w: {
    paths: ['M -46 -60 L -23 -10 L 0 -54 L 23 -10 L 46 -60'],
    dots: [[-46, -60]],
    centerBoundsX: [-46, 46],
    centerBoundsY: [-60, -10],
  },
  x: {
    paths: ['M -24 -60 L 24 -10', 'M 24 -60 L -24 -10'],
    dots: [[-24, -60], [24, -60]],
    centerBoundsX: [-24, 24],
    centerBoundsY: [-60, -10],
  },
  y: {
    paths: ['M -24 -60 L 0 -18', 'M 24 -60 L -14 38'],
    dots: [[-24, -60], [24, -60]],
    centerBoundsX: [-24, 24],
    centerBoundsY: [-60, 38],
  },
  z: {
    paths: ['M -24 -60 L 24 -60 L -24 -10 L 24 -10'],
    dots: [[-24, -60]],
    centerBoundsX: [-24, 24],
    centerBoundsY: [-60, -10],
  },

  // ── Digits 0–9 (outer height 140, matching capitals) ──────────────────────
  0: {
    paths: ['M 30 -70 A 30 60 0 1 0 -30 -70 A 30 60 0 1 0 30 -70 Z'],
    dots: [[21.2, -112.4]],
    centerBoundsX: [-30, 30],
    centerBoundsY: [-130, -10],
  },
  1: {
    paths: ['M 0 -130 L 0 -10'],
    dots: [[0, -130]],
    centerBoundsX: [0, 0],
    centerBoundsY: [-130, -10],
  },
  2: {
    paths: ['M -29 -101 C -24 -135 30 -135 30 -100 C 30 -72 -15 -31 -31 -10 L 31 -10'],
    dots: [[-29, -101]],
    centerBoundsX: [-31, 31],
    centerBoundsY: [-130, -10],
  },
  3: {
    paths: [
      'M -27 -110 C -17 -135 29 -132 29 -101 C 29 -78 6 -71 -11 -71 C 8 -71 31 -61 31 -35 C 31 -5 -18 -5 -30 -28',
    ],
    dots: [[-27, -110]],
    centerBoundsX: [-30, 31],
    centerBoundsY: [-130, -10],
  },
  4: {
    paths: ['M -29 -130 L -29 -62 L 28 -62', 'M 28 -130 L 28 -10'],
    dots: [[-29, -130], [28, -130]],
    centerBoundsX: [-29, 28],
    centerBoundsY: [-130, -10],
  },
  5: {
    paths: ['M 29 -130 L -28 -130 L -28 -74 C -5 -87 31 -74 31 -43 C 31 -6 -18 -5 -30 -28'],
    dots: [[-28, -130]],
    centerBoundsX: [-30, 31],
    centerBoundsY: [-130, -10],
  },
  6: {
    paths: ['M 22 -128 C -20 -112 -31 -73 -31 -43 C -31 -5 31 -5 31 -43 C 31 -77 -23 -77 -30 -46'],
    dots: [[22, -128]],
    centerBoundsX: [-31, 31],
    centerBoundsY: [-130, -10],
  },
  7: {
    paths: ['M -31 -130 L 31 -130 L -15 -10'],
    dots: [[-31, -130]],
    centerBoundsX: [-31, 31],
    centerBoundsY: [-130, -10],
  },
  8: {
    paths: [
      'M 0 -75 A 26 27.5 0 1 1 0 -130 A 26 27.5 0 1 1 0 -75 Z',
      'M 0 -75 A 32 32.5 0 1 1 0 -10 A 32 32.5 0 1 1 0 -75 Z',
    ],
    dots: [[21, -118]],
    centerBoundsX: [-32, 32],
    centerBoundsY: [-130, -10],
  },
  9: {
    paths: [
      'M 30 -94 C 18 -132 -31 -132 -31 -91 C -31 -52 18 -52 30 -77',
      'M 30 -130 L 30 -10',
    ],
    dots: [[25, -101]],
    centerBoundsX: [-31, 30],
    centerBoundsY: [-130, -10],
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
export const TRACE_CAP_HEIGHT_MULT = 1.4;
/** Outer x-height of the vector trace glyphs, × H (exact 50% of cap height). */
export const TRACE_X_HEIGHT_MULT = 0.7;
/** Box-row heights (layout engine): tall boxes reach 2.0 × H, x-height boxes 1.0 × H (exact 50%). */
const BOX_TALL_MULT = 2.0;
const BOX_X_HEIGHT_MULT = 1.0;

/**
 * Top and middle guide-line heights above the baseline (inches) for one row (Nick, 2026-12-20).
 * Both Trace rows and Copy / Boxes rows place the middle line at exact 50% between baseline and top.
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
/** Model glyph size relative to the trace glyph (× modelFontScale). Cap ≈ 0.81 H at 100%. */
export const MODEL_GLYPH_SCALE = 0.58;
/** Solid model stroke width in glyph units (scales with the glyph). */
export const MODEL_STROKE_UNITS = 11;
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
  // Glyph paths sit TUBE_HALF_WIDTH_UNITS inside the outer tube; the solid stroke is thinner,
  // so shift the model letter down so its ink still rests on the model baseline.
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
