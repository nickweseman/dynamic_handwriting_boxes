import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, layoutDocument } from '../src/engine/index.ts';
import {
  CALIBRATION_PRINT_CROP_IN,
  IOS_PRINT_MARGIN_IN,
  IOS_PRINT_MARGIN_Y_IN,
  IOS_PRINT_WIDTH_IN,
  iosLayoutOptions,
  iosLayoutSettings,
  printsTrueSizeOnIos,
  sheetPrintCrop,
} from '../src/lib/printArea.ts';

describe('iPad AirPrint print area (iOS fits content width to 7.5 in)', () => {
  it('raises margins to the iPad floor without touching box size', () => {
    const s = iosLayoutSettings({ ...DEFAULT_SETTINGS, marginIn: 0.5 });
    expect(s.marginIn).toBe(IOS_PRINT_MARGIN_IN);
    expect(s.xHeightIn).toBe(DEFAULT_SETTINGS.xHeightIn);
    const wide = { ...DEFAULT_SETTINGS, marginIn: 0.7 };
    expect(iosLayoutSettings(wide)).toBe(wide);
    expect(iosLayoutOptions(DEFAULT_SETTINGS).marginYIn).toBe(IOS_PRINT_MARGIN_Y_IN);
  });

  it('crops a portrait page to exactly 7.5 in wide, centered, 9.0 in tall', () => {
    const crop = sheetPrintCrop({ widthIn: 8.5, heightIn: 11 }, IOS_PRINT_MARGIN_Y_IN);
    expect(crop).toEqual({ x: 0.5, y: 1, width: 7.5, height: 9 });
    expect(printsTrueSizeOnIos(crop)).toBe(true);
  });

  it('calibration crop is exactly 7.5 in wide and fits one sheet', () => {
    expect(CALIBRATION_PRINT_CROP_IN.width).toBe(IOS_PRINT_WIDTH_IN);
    expect(printsTrueSizeOnIos(CALIBRATION_PRINT_CROP_IN)).toBe(true);
    // Calibration content spans x 0.75–7.75 in.
    expect(CALIBRATION_PRINT_CROP_IN.x).toBeLessThanOrEqual(0.75);
    expect(CALIBRATION_PRINT_CROP_IN.x + CALIBRATION_PRINT_CROP_IN.width).toBeGreaterThanOrEqual(7.75);
  });

  it('every laid-out box stays inside the printed crop, at every preset size and margin', () => {
    const text = "Many people help me write. My dog, Spot, has 3 balls! I don't like it. ".repeat(6);
    for (const xHeightIn of [0.32, 0.4, 0.5, 0.6, 0.7]) {
      for (const marginIn of [0.4, 0.5, 0.75]) {
        const settings = iosLayoutSettings({ ...DEFAULT_SETTINGS, xHeightIn, marginIn });
        const options = iosLayoutOptions(settings);
        const doc = layoutDocument(text, settings, options);
        for (const page of doc.pages) {
          const crop = sheetPrintCrop(page, options.marginYIn);
          expect(printsTrueSizeOnIos(crop)).toBe(true);
          for (const block of page.blocks) {
            for (const row of block.rows) {
              if (row.startMarkerXIn !== null) expect(row.startMarkerXIn).toBeGreaterThan(crop.x);
              for (const word of row.words) {
                expect(word.xIn).toBeGreaterThanOrEqual(crop.x);
                expect(word.xIn + word.widthIn).toBeLessThanOrEqual(crop.x + crop.width + 1e-9);
              }
            }
            expect(block.topYIn).toBeGreaterThanOrEqual(crop.y);
            expect(block.bottomYIn).toBeLessThanOrEqual(crop.y + crop.height + 1e-9);
          }
        }
      }
    }
  });
});

describe('calibration page on iPad', () => {
  it('sample row at the largest size (0.70 in) stays inside the calibration crop', () => {
    // Mirrors CalibrationSvg: sample laid out at 0.75 in margins, block moved to start at y 5.2 in.
    const doc = layoutDocument('Many people help.', {
      ...DEFAULT_SETTINGS,
      xHeightIn: 0.7,
      marginIn: 0.75,
      rowModes: ['trace', 'copy'],
    });
    const block = doc.pages[0].blocks[0];
    const bottom = block.bottomYIn - block.topYIn + 5.2;
    expect(bottom).toBeLessThanOrEqual(CALIBRATION_PRINT_CROP_IN.y + CALIBRATION_PRINT_CROP_IN.height);
  });
});
