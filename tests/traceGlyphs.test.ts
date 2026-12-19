import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, layoutDocument } from '../src/engine/index.ts';
import { sanitizeSettings } from '../src/lib/storage.ts';
import { glyphInk, outlineGlyphGeometry, START_DOT_CHARS, START_DOTS } from '../src/lib/traceGlyphs.ts';

const ALL = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

describe('start-dot table', () => {
  it('covers every letter and digit with at least one dot', () => {
    for (const ch of ALL) {
      expect(START_DOTS[ch]?.length, ch).toBeGreaterThan(0);
      expect(glyphInk(ch), ch).toBeDefined();
    }
    expect(START_DOT_CHARS.length).toBe(ALL.length);
  });

  it('puts every dot inside its glyph ink box', () => {
    for (const ch of ALL) {
      const [, left, right, top, bottom] = glyphInk(ch)!;
      for (const [x, y] of START_DOTS[ch]) {
        expect(x, ch).toBeGreaterThanOrEqual(left);
        expect(x, ch).toBeLessThanOrEqual(right);
        expect(y, ch).toBeGreaterThanOrEqual(bottom);
        expect(y, ch).toBeLessThanOrEqual(top);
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
              expect(g.measured, box.char).toBe(true);
              expect(g.scaleX).toBeLessThanOrEqual(1);
              const [, left, right] = glyphInk(box.char)!;
              const em = g.fontSizeIn / 1000;
              const inkL = g.originXIn + left * em * g.scaleX;
              const inkR = g.originXIn + right * em * g.scaleX;
              expect(inkL, box.char).toBeGreaterThanOrEqual(box.xIn - 1e-9);
              expect(inkR, box.char).toBeLessThanOrEqual(box.xIn + box.widthIn + 1e-9);
              for (const d of g.dots) {
                expect(d.xIn).toBeGreaterThan(box.xIn);
                expect(d.xIn).toBeLessThan(box.xIn + box.widthIn);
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

describe('start dots match the Starting Dots specimen review (2026-12-19)', () => {
  it('has one dot per stroke for the multi-stroke letters', () => {
    const counts: Record<string, number> = {
      A: 2, F: 2, T: 2, E: 3, G: 2, H: 3, I: 3, Q: 2, R: 2, Y: 2, K: 2, X: 2,
      f: 2, i: 2, j: 2, t: 2, k: 2, x: 2, '4': 2,
      d: 1, o: 1, O: 1, '0': 1, v: 1, y: 1, a: 1, c: 1,
    };
    for (const [ch, n] of Object.entries(counts)) expect(START_DOTS[ch].length, ch).toBe(n);
  });

  it('T starts with the top bar (left end) before the stem', () => {
    const [bar, stem] = START_DOTS.T;
    expect(bar[0]).toBeLessThan(stem[0] - 150);
    expect(Math.abs(bar[1] - stem[1])).toBeLessThan(20);
  });

  it('o, O, Q and 0 start at about 2 o\'clock (upper right of the glyph centre)', () => {
    for (const ch of ['o', 'O', 'Q', '0']) {
      const [, left, right, top, bottom] = glyphInk(ch)!;
      const cx = (left + right) / 2;
      const cy = (top + Math.max(bottom, 0)) / 2;
      const [x, y] = START_DOTS[ch][0];
      const angle = (Math.atan2(y - cy, x - cx) * 180) / Math.PI; // 0 = 3 o'clock, 90 = 12
      expect(angle, ch).toBeGreaterThan(15);
      expect(angle, ch).toBeLessThan(60);
    }
  });

  it('i and j put their second dot on the tittle, above the stem dot', () => {
    for (const ch of ['i', 'j']) {
      const [stem, tittle] = START_DOTS[ch];
      expect(tittle[1]).toBeGreaterThan(600);
      expect(tittle[1]).toBeGreaterThan(stem[1]);
    }
  });
});
