import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, layoutDocument } from '../src/engine/index.ts';
import { sanitizeSettings } from '../src/lib/storage.ts';
import { guideLineHeightsIn, modelGlyphGeometry } from '../src/lib/traceGlyphs.ts';

const ALL = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

describe('Copy-row model letters line up with their boxes (Nick, 2026-12-20)', () => {
  it('centres every model letter on its own box and keeps it inside the box', () => {
    for (const xHeightIn of [0.32, 0.4, 0.5, 0.6]) {
      for (const scale of [0.75, 1, 1.35]) {
        const settings = { ...DEFAULT_SETTINGS, xHeightIn, modelFontScale: scale, rowModes: ['copy' as const] };
        const layout = layoutDocument(ALL.split('').join(' '), settings);
        for (const page of layout.pages)
          for (const block of page.blocks)
            for (const row of block.rows)
              for (const word of row.words)
                for (const box of word.boxes) {
                  const g = modelGlyphGeometry(box.char, box.xIn, box.widthIn, row.modelBaselineYIn!, xHeightIn, scale);
                  expect(g.glyph, box.char).toBeDefined();
                  const mid = (g.inkLeftIn + g.inkRightIn) / 2;
                  expect(mid, box.char).toBeCloseTo(box.xIn + box.widthIn / 2, 6);
                  expect(g.inkLeftIn, box.char).toBeGreaterThanOrEqual(box.xIn - 1e-9);
                  expect(g.inkRightIn, box.char).toBeLessThanOrEqual(box.xIn + box.widthIn + 1e-9);
                }
      }
    }
  });
});

describe('top / middle guide lines (Nick, 2026-12-20)', () => {
  it('default off, baseline on, sanitized', () => {
    expect(DEFAULT_SETTINGS.showTopLine).toBe(false);
    expect(DEFAULT_SETTINGS.showMidLine).toBe(false);
    const s = sanitizeSettings({ ...DEFAULT_SETTINGS, showTopLine: 'yes', showMidLine: true } as never);
    expect(s.showTopLine).toBe(false);
    expect(s.showMidLine).toBe(true);
  });

  it('box rows put lines at box tops; trace rows at the trace letter heights', () => {
    const H = 0.4;
    expect(guideLineHeightsIn('copy', H)).toEqual({ topIn: 1.6 * H, midIn: H });
    const t = guideLineHeightsIn('trace', H);
    expect(t.topIn).toBeCloseTo(1.6 * H, 9);
    expect(t.midIn).toBeCloseTo(0.86 * H, 9);
  });
});
