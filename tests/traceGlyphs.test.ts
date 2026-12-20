import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, getCharWidthMult, layoutDocument } from '../src/engine/index.ts';
import { sanitizeSettings } from '../src/lib/storage.ts';
import {
  outlineGlyphGeometry,
  START_DOT_CHARS,
  START_DOTS,
  TRACE_OVERHANG_MULT,
  TUBE_HALF_WIDTH_UNITS,
  VECTOR_GLYPHS,
} from '../src/lib/traceGlyphs.ts';

const ALL = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

describe('vector trace glyph & start-dot table', () => {
  it('covers every letter and digit with paths and at least one start dot', () => {
    for (const ch of ALL) {
      const g = VECTOR_GLYPHS[ch];
      expect(g, ch).toBeDefined();
      expect(g.paths.length, ch).toBeGreaterThan(0);
      expect(START_DOTS[ch]?.length, ch).toBeGreaterThan(0);
    }
    expect(START_DOT_CHARS.length).toBe(ALL.length);
  });

  it('keeps every dot within its glyph outer ink bounds', () => {
    for (const ch of ALL) {
      const g = VECTOR_GLYPHS[ch];
      const [minX, maxX] = g.centerBoundsX;
      const [minY, maxY] = g.centerBoundsY;
      for (const [x, y] of g.dots) {
        expect(x, ch).toBeGreaterThanOrEqual(minX - TUBE_HALF_WIDTH_UNITS);
        expect(x, ch).toBeLessThanOrEqual(maxX + TUBE_HALF_WIDTH_UNITS);
        expect(y, ch).toBeGreaterThanOrEqual(minY - TUBE_HALF_WIDTH_UNITS);
        expect(y, ch).toBeLessThanOrEqual(maxY + TUBE_HALF_WIDTH_UNITS);
      }
    }
  });
});

describe('outline trace geometry in real layout boxes', () => {
  it('never stretches, and keeps letters and dots inside their boxes at every preset', () => {
    for (const xHeightIn of [0.32, 0.4, 0.5, 0.6]) {
      const settings = { ...DEFAULT_SETTINGS, xHeightIn, rowModes: ['trace' as const] };
      const layout = layoutDocument(ALL.split('').join(' '), settings);
      for (const page of layout.pages)
        for (const block of page.blocks)
          for (const row of block.rows)
            for (const word of row.words)
              for (const box of word.boxes) {
                const g = outlineGlyphGeometry(box.char, box.xIn, box.widthIn, row.baselineYIn, xHeightIn);
                expect(g.glyph, box.char).toBeDefined();
                expect(g.scaleX, box.char).toBeLessThanOrEqual(1);
                const overhangIn = TRACE_OVERHANG_MULT * xHeightIn;
                expect(g.inkLeftIn, box.char).toBeGreaterThanOrEqual(box.xIn - overhangIn - 1e-9);
                expect(g.inkRightIn, box.char).toBeLessThanOrEqual(box.xIn + box.widthIn + overhangIn + 1e-9);
                for (const d of g.dots) {
                  expect(d.xIn, box.char).toBeGreaterThan(box.xIn - overhangIn);
                  expect(d.xIn, box.char).toBeLessThan(box.xIn + box.widthIn + overhangIn);
                }
              }
    }
  });
});

describe('trace style settings', () => {
  it('defaults to outline letters with start dots on', () => {
    expect(DEFAULT_SETTINGS.traceStyle).toBe('outline');
    expect(DEFAULT_SETTINGS.startDotsOn).toBe(true);
  });

  it('sanitizes stored values', () => {
    const bad = sanitizeSettings({ ...DEFAULT_SETTINGS, traceStyle: 'fancy', startDotsOn: 'yes' } as never);
    expect(bad.traceStyle).toBe('outline');
    expect(bad.startDotsOn).toBe(true);
    const ok = sanitizeSettings({ ...DEFAULT_SETTINGS, traceStyle: 'dotted', startDotsOn: true });
    expect(ok.traceStyle).toBe('dotted');
    expect(ok.startDotsOn).toBe(true);
  });
});

describe('start dots match Nick\'s reference drawings (2026-12-19)', () => {
  it('has exact stroke-start dot counts per Nick\'s drawings', () => {
    const counts: Record<string, number> = {
      // Multi-dot capitals
      A: 2, E: 3, F: 2, H: 3, I: 3, K: 2, Q: 2, T: 2, X: 2, Y: 2,
      // Single-dot capitals (including G, R per Nick's drawing; I has bars since 2026-12-20)
      B: 1, C: 1, D: 1, G: 1, J: 1, L: 1, M: 1, N: 1, O: 1, P: 1, R: 1, S: 1, U: 1, V: 1, W: 1, Z: 1,
      // Multi-dot lowercase (including 2-dot y per Nick's drawing)
      f: 2, i: 2, j: 2, k: 2, t: 2, x: 2, y: 2,
      // Single-dot lowercase
      a: 1, b: 1, c: 1, d: 1, e: 1, g: 1, h: 1, l: 1, m: 1, n: 1, o: 1, p: 1, q: 1, r: 1, s: 1, u: 1, v: 1, w: 1, z: 1,
      // Digits (open-top 4 has 2 dots, all others 1)
      '0': 1, '1': 1, '2': 1, '3': 1, '4': 2, '5': 1, '6': 1, '7': 1, '8': 1, '9': 1,
    };
    for (const [ch, n] of Object.entries(counts)) {
      expect(START_DOTS[ch].length, ch).toBe(n);
    }
  });

  it('I has top and bottom bars (Nick, 2026-12-20)', () => {
    const I = VECTOR_GLYPHS.I;
    expect(I.paths.length).toBe(3);
    expect(I.centerBoundsX[1] - I.centerBoundsX[0]).toBeGreaterThanOrEqual(40);
  });

  it('t and f are wide, full ascender height, with the bar right on the 50% midline (Nick, 2026-12-20)', () => {
    for (const ch of ['t', 'f']) {
      const g = VECTOR_GLYPHS[ch];
      expect(g.centerBoundsX[1] - g.centerBoundsX[0], ch).toBeGreaterThanOrEqual(50);
      expect(g.centerBoundsY[0], ch).toBe(-130);
      expect(g.dots[1][1], ch).toBe(-65);
      // generous stem above the bar (65 units = half the height)
      expect(g.dots[1][1] - g.centerBoundsY[0], ch).toBeGreaterThanOrEqual(60);
    }
  });

  it('h has full ascender stem with arch at the 50% midline (Nick, 2026-12-20)', () => {
    const h = VECTOR_GLYPHS.h;
    expect(h.centerBoundsY[0]).toBe(-130);
    expect(h.paths[1].startsWith('M -25 -42 ')).toBe(true);
  });

  it('capital N is wider than standard capitals and slightly narrower than W (Nick, 2026-12-20)', () => {
    const span = (ch: string) => VECTOR_GLYPHS[ch].centerBoundsX[1] - VECTOR_GLYPHS[ch].centerBoundsX[0];
    expect(span('N')).toBeGreaterThan(span('H') + 15);
    expect(span('N')).toBeLessThan(span('W'));
    expect(getCharWidthMult('N')).toBeGreaterThan(getCharWidthMult('H'));
    expect(getCharWidthMult('N')).toBeLessThan(getCharWidthMult('W'));
  });

  it('T starts with the top bar (left end) before the stem', () => {
    const [bar, stem] = START_DOTS.T;
    expect(bar[0]).toBeLessThan(stem[0] - 15);
    expect(Math.abs(bar[1] - stem[1])).toBeLessThan(2);
  });

  it('o, O, Q and 0 start at about 2 o\'clock (upper right of the glyph centre)', () => {
    for (const ch of ['o', 'O', 'Q', '0']) {
      const g = VECTOR_GLYPHS[ch];
      const cx = (g.centerBoundsX[0] + g.centerBoundsX[1]) / 2;
      const cy = (g.centerBoundsY[0] + g.centerBoundsY[1]) / 2;
      const [x, y] = g.dots[0];
      // Note y points down, so negate (y - cy) for standard Cartesian angle (0 = 3 o'clock, 90 = 12)
      const angle = (Math.atan2(-(y - cy), x - cx) * 180) / Math.PI;
      expect(angle, ch).toBeGreaterThan(20);
      expect(angle, ch).toBeLessThan(70);
    }
  });

  it('i and j put their second dot on the tittle, above the stem dot', () => {
    for (const ch of ['i', 'j']) {
      const [stem, tittle] = START_DOTS[ch];
      expect(tittle[1]).toBeLessThan(stem[1] - 20);
      expect(VECTOR_GLYPHS[ch].tittle).toEqual(tittle);
    }
  });
});
