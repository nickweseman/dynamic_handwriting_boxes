/**
 * Outline trace letters + start dots (Nick, Phase 3 request, 2026-12-19).
 *
 * Trace rows can draw each letter as a hollow outline of Andika Bold (the bundled SIL OFL model
 * font), modeled on the "starting dot outline" letter-box cards Nick uses, with a solid dot where
 * each pen stroke starts. No third-party start-dot font is bundled (those are personal-use only);
 * the dot positions below are this project's own data.
 *
 * All glyph numbers are Andika Bold font units per 1000 em, y up from the baseline, measured in
 * the browser on the bundled Andika-Bold.woff2 (2026-12-19). t and y are the straight-stem /
 * straight-tail alternates (cv56, cv67; enabled for all sheet SVG text in src/index.css).
 *
 * START DOTS: one dot per stroke start, in stroke order, US manuscript (checked against the
 * Starting Dots teacher-font specimen, 2026-12-19):
 *   - Pull-down stems start at the top. Bars/crossbars get their own dot at their left end
 *     (A F E H I f t), except a bar that starts exactly where an earlier stroke starts (top bar
 *     of E/F starts at the stem top, so it shares that dot). T: top bar first, then the stem.
 *   - i/j: stem, then a dot on the tittle. Q: circle, then tail. R: stem+bowl, then the leg.
 *     G: curve, then the bar. Y: left arm, then right arm. K/X/k/x/H: one dot per stroke.
 *   - "Magic c" letters c a d g q start on the curve just right of top; o/O/Q/0 start at about
 *     2 o'clock on the curve.
 *   - d (decision): one dot at the top of the magic-c bowl, not at the stem top. The bowl is drawn
 *     first and the stem is the same pen-down stroke continuing up and back down, so no second dot.
 *   - Single-stroke letters keep one dot: v, w, z, lowercase y (drawn here as one stroke like
 *     the specimen's single dot), and the curve/loop letters b c e h m n p r s u.
 * Each target was snapped to the centre of the real Andika Bold stroke by scanning the rendered
 * glyph. Nick approved the chart (2026-12-19); later fixes go in this table.
 */

/** [advanceWidth, inkLeft, inkRight, inkTop, inkBottom(-descent)] in Andika Bold 1/1000 em. */
type GlyphInk = readonly [number, number, number, number, number];

const INK: Record<string, GlyphInk> = {
  a: [613, 47, 578, 516, -16], b: [593, 47, 563, 781, -16], c: [499, 31, 469, 516, -16],
  d: [618, 47, 594, 781, -16], e: [542, 31, 500, 516, -16], f: [391, 16, 422, 797, 0],
  g: [579, 47, 531, 516, -234], h: [603, 47, 547, 781, 0], i: [313, 63, 250, 766, 0],
  j: [327, -94, 266, 766, -234], k: [556, 47, 563, 781, 0], l: [313, 78, 234, 781, 0],
  m: [859, 47, 797, 516, 0], n: [608, 47, 547, 516, 0], o: [566, 31, 531, 516, -16],
  p: [603, 47, 563, 516, -250], q: [591, 47, 547, 516, -250], r: [486, 47, 484, 516, 0],
  s: [505, 47, 469, 516, -16], t: [432, 18, 381, 671, 0], u: [608, 63, 578, 500, -16],
  v: [539, 0, 547, 500, 0], w: [767, 16, 750, 500, 0], x: [579, 16, 563, 500, 0],
  y: [537, 10, 526, 498, -238], z: [518, 47, 484, 500, 0],
  A: [725, 16, 688, 719, 0], B: [676, 63, 609, 719, -16], C: [676, 31, 625, 734, -16],
  D: [725, 63, 672, 719, -16], E: [592, 63, 547, 719, 0], F: [586, 63, 531, 719, 0],
  G: [719, 31, 656, 734, -16], H: [740, 63, 656, 719, 0], I: [510, 63, 438, 719, 0],
  J: [503, 16, 422, 719, -16], K: [698, 63, 672, 719, 0], L: [552, 63, 531, 719, 0],
  M: [906, 63, 828, 719, 0], N: [754, 63, 672, 719, 0], O: [732, 31, 688, 734, -16],
  P: [623, 63, 594, 719, 0], Q: [754, 31, 750, 734, -125], R: [674, 63, 656, 719, 0],
  S: [607, 31, 563, 734, -16], T: [618, 16, 594, 719, 0], U: [728, 63, 641, 719, -16],
  V: [715, 0, 703, 719, 0], W: [1042, 16, 1016, 719, 0], X: [667, 16, 641, 719, 0],
  Y: [666, 0, 656, 719, 0], Z: [610, 31, 578, 719, 0],
  0: [605, 31, 563, 734, -16], 1: [605, 94, 531, 719, 0], 2: [605, 63, 547, 734, 0],
  3: [605, 47, 563, 734, -16], 4: [605, 31, 578, 719, 0], 5: [605, 47, 547, 719, -16],
  6: [605, 47, 578, 734, -16], 7: [605, 47, 563, 719, 0], 8: [605, 31, 563, 734, -16],
  9: [605, 31, 563, 734, -16],
};

/** Stroke-start dots, [x, y] in Andika Bold 1/1000 em from the glyph origin, in stroke order. */
export const START_DOTS: Record<string, ReadonlyArray<readonly [number, number]>> = {
  a: [[430, 467]], b: [[117, 739]], c: [[422, 442]], d: [[379, 460]], e: [[82, 270]],
  f: [[382, 737], [47, 466]], g: [[419, 464]], h: [[117, 739]], i: [[156, 465], [156, 705]], j: [[200, 465], [200, 705]],
  k: [[117, 739], [485, 476]], l: [[156, 746]], m: [[110, 465]], n: [[110, 465]],
  o: [[446, 397]], p: [[110, 465]], q: [[379, 466]], r: [[110, 465]], s: [[397, 447]],
  t: [[159, 635], [43, 450]], u: [[120, 465]], v: [[61, 465]], w: [[70, 465]],
  x: [[79, 470], [493, 469]], y: [[66, 464]], z: [[95, 464]],
  A: [[352, 683], [200, 220]], B: [[120, 684]], C: [[557, 602]], D: [[120, 684]], E: [[120, 683], [150, 380], [150, 32]],
  F: [[120, 683], [150, 380]], G: [[580, 601], [420, 330]], H: [[120, 683], [600, 683], [200, 370]],
  I: [[250, 683], [96, 684], [96, 30]],
  J: [[350, 683]], K: [[120, 683], [589, 696]], L: [[120, 683]], M: [[133, 682]],
  N: [[120, 683]], O: [[576, 587]], P: [[120, 683]], Q: [[589, 583], [470, 90]],
  R: [[120, 683], [340, 300]],
  S: [[495, 625]], T: [[54, 682], [305, 683]], U: [[120, 683]], V: [[52, 685]], W: [[53, 684]],
  X: [[71, 694], [587, 695]], Y: [[56, 689], [597, 687]], Z: [[81, 683]],
  0: [[477, 608]], 1: [[320, 683]], 2: [[120, 620]], 3: [[120, 643]],
  4: [[313, 631], [450, 683]], 5: [[127, 682]], 6: [[477, 674]], 7: [[74, 682]],
  8: [[468, 640]], 9: [[442, 642]],
};

/** Outline trace font size as a multiple of x-height H: Andika x-height (0.5 em) = 0.8 H. */
export const OUTLINE_TRACE_FONT_MULT = 1.6;
/** Horizontal room left on each side of the letter inside its box, × H. */
export const OUTLINE_SIDE_PAD_MULT = 0.03;
/** Visible outline line width × H (drawn outside the glyph, so the letter grows by this). */
export const OUTLINE_STROKE_MULT = 0.06;
/** Start dot radius × H. */
export const START_DOT_RADIUS_MULT = 0.1;

export const START_DOT_CHARS: readonly string[] = Object.keys(START_DOTS);

export interface OutlineGlyphGeometry {
  /** Font size in inches. */
  fontSizeIn: number;
  /** Horizontal squeeze (≤ 1) so the letter fits its box width; vertical is never scaled. */
  scaleX: number;
  /** x (inches) of the glyph origin after centring its ink in the box, before scaleX. */
  originXIn: number;
  /** Start dots in inches (page coordinates), empty for characters without data. */
  dots: Array<{ xIn: number; yIn: number }>;
  dotRadiusIn: number;
  /** True when the char has measured ink (letters/digits); punctuation falls back to centring. */
  measured: boolean;
}

/**
 * Geometry for one outline trace letter in a box: centred on the box by its ink, squeezed
 * horizontally only if wider than the box, baseline on the row baseline.
 */
export function outlineGlyphGeometry(
  char: string,
  boxXIn: number,
  boxWidthIn: number,
  baselineYIn: number,
  xHeightIn: number,
): OutlineGlyphGeometry {
  const fontSizeIn = OUTLINE_TRACE_FONT_MULT * xHeightIn;
  const em = fontSizeIn / 1000;
  const centerX = boxXIn + boxWidthIn / 2;
  const ink = INK[char];
  const dotRadiusIn = START_DOT_RADIUS_MULT * xHeightIn;

  if (!ink) {
    return { fontSizeIn, scaleX: 1, originXIn: centerX, dots: [], dotRadiusIn, measured: false };
  }

  const [, inkLeft, inkRight] = ink;
  const inkWidthIn = (inkRight - inkLeft) * em;
  const room = Math.max(0.05, boxWidthIn - 2 * (OUTLINE_SIDE_PAD_MULT + OUTLINE_STROKE_MULT) * xHeightIn);
  const scaleX = Math.min(1, room / inkWidthIn);
  const inkCenterEm = (inkLeft + inkRight) / 2;
  // Origin such that the ink centre lands on the box centre after scaling about the box centre.
  const originXIn = centerX - inkCenterEm * em * scaleX;

  const dots = (START_DOTS[char] ?? []).map(([dx, dy]) => ({
    xIn: originXIn + dx * em * scaleX,
    yIn: baselineYIn - dy * em,
  }));

  return { fontSizeIn, scaleX, originXIn, dots, dotRadiusIn, measured: true };
}

/** Ink box of a measured glyph in em/1000 units (for tests and the chart). */
export function glyphInk(char: string): GlyphInk | undefined {
  return INK[char];
}
