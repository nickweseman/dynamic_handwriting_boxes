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
  it('defaults to outline letters with start dots off', () => {
    expect(DEFAULT_SETTINGS.traceStyle).toBe('outline');
    expect(DEFAULT_SETTINGS.showStartDots).toBe(false);
  });

  it('sanitizes stored values', () => {
    const bad = sanitizeSettings({ ...DEFAULT_SETTINGS, traceStyle: 'fancy', showStartDots: 'yes' } as never);
    expect(bad.traceStyle).toBe('outline');
    expect(bad.showStartDots).toBe(false);
    const ok = sanitizeSettings({ ...DEFAULT_SETTINGS, traceStyle: 'dotted', showStartDots: true });
    expect(ok.traceStyle).toBe('dotted');
    expect(ok.showStartDots).toBe(true);
  });
});
