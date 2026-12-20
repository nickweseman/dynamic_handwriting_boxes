import { describe, expect, it } from 'vitest';
import {
  createDefaultCompareLines,
  DEFAULT_COMPARE_TEXT,
  layoutComparePage,
} from '../src/lib/compareLayout.ts';

describe('multi-line comparison calibration layout', () => {
  it('fits the 3 default lines (S 0.32, M 0.40, L 0.50 Trace -> Copy) on one US Letter portrait page', () => {
    const lines = createDefaultCompareLines();
    const layout = layoutComparePage(DEFAULT_COMPARE_TEXT, lines, 'portrait', false);
    expect(layout.sections).toHaveLength(3);
    expect(layout.overflowsPage).toBe(false);
    expect(layout.contentBottomYIn).toBeLessThanOrEqual(layout.pageHeightIn - layout.marginYIn);

    // Sections stack monotonically without overlapping
    for (let i = 1; i < layout.sections.length; i++) {
      expect(layout.sections[i].topYIn).toBeGreaterThan(layout.sections[i - 1].bottomYIn);
    }
  });

  it('flags overflow without shrinking boxes when 3 huge lines exceed one page', () => {
    const lines = createDefaultCompareLines().map((l) => ({
      ...l,
      settings: { ...l.settings, xHeightIn: 0.65, rowModes: ['trace', 'copy'] as const },
    }));
    const layout = layoutComparePage(
      DEFAULT_COMPARE_TEXT,
      lines.map((l) => ({ ...l, settings: { ...l.settings, rowModes: [...l.settings.rowModes] } })),
      'portrait',
      false,
    );
    expect(layout.overflowsPage).toBe(true);
    // Box sizes never shrink
    for (const section of layout.sections) {
      expect(section.settings.xHeightIn).toBe(0.65);
    }
  });

  it('omits disabled lines and handles empty sample text cleanly', () => {
    const lines = createDefaultCompareLines();
    lines[1].enabled = false;
    const layout = layoutComparePage('', lines, 'portrait', false);
    expect(layout.sections).toHaveLength(2);
    expect(layout.sections.map((s) => s.id)).toEqual([1, 3]);
    expect(layout.overflowsPage).toBe(false);
  });

  it('uses iPad margins when isIpad is true', () => {
    const lines = createDefaultCompareLines().map((l) => ({
      ...l,
      settings: { ...l.settings, rowModes: ['trace'] as const },
    }));
    const layout = layoutComparePage(
      DEFAULT_COMPARE_TEXT,
      lines.map((l) => ({ ...l, settings: { ...l.settings, rowModes: [...l.settings.rowModes] } })),
      'portrait',
      true,
    );
    expect(layout.marginIn).toBeGreaterThanOrEqual(0.55);
    expect(layout.marginYIn).toBeGreaterThanOrEqual(1.05);
    expect(layout.overflowsPage).toBe(false);
  });
});
