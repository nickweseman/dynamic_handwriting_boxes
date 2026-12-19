import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, layoutDocument } from '../src/engine/index.ts';
import {
  CALIBRATION_PRINT_CROP_IN,
  IOS_PRINT_MARGIN_IN,
  IOS_PRINT_MARGIN_Y_IN,
  fitsIosPrintArea,
  iosLayoutOptions,
  iosLayoutSettings,
  sheetPrintCrop,
} from '../src/lib/printArea.ts';

describe('iPad AirPrint print area', () => {
  it('raises margins to the iPad floor without touching box size', () => {
    const s = iosLayoutSettings({ ...DEFAULT_SETTINGS, marginIn: 0.5 });
    expect(s.marginIn).toBe(IOS_PRINT_MARGIN_IN);
    expect(s.xHeightIn).toBe(DEFAULT_SETTINGS.xHeightIn);
    const wide = { ...DEFAULT_SETTINGS, marginIn: 0.9 };
    expect(iosLayoutSettings(wide)).toBe(wide);
  });

  it('crops a portrait page to a region iOS prints at true size', () => {
    const crop = sheetPrintCrop({ widthIn: 8.5, heightIn: 11 }, IOS_PRINT_MARGIN_IN, IOS_PRINT_MARGIN_Y_IN);
    expect(crop).toEqual({ x: 0.75, y: 1, width: 7, height: 9 });
    expect(fitsIosPrintArea(crop)).toBe(true);
  });

  it('calibration crop fits the measured area', () => {
    expect(fitsIosPrintArea(CALIBRATION_PRINT_CROP_IN)).toBe(true);
  });

  it('every laid-out box stays inside the printed crop', () => {
    const settings = iosLayoutSettings({ ...DEFAULT_SETTINGS, xHeightIn: 0.6 });
    const text = 'Many people help me write. My dog, Spot, has 3 balls! I don\'t like it. '.repeat(6);
    const options = iosLayoutOptions(settings);
    const doc = layoutDocument(text, settings, options);
    expect(doc.pages.length).toBeGreaterThan(1);
    for (const page of doc.pages) {
      const crop = sheetPrintCrop(page, settings.marginIn, options.marginYIn);
      for (const block of page.blocks) {
        for (const row of block.rows) {
          for (const word of row.words) {
            expect(word.xIn).toBeGreaterThanOrEqual(crop.x);
            expect(word.xIn + word.widthIn).toBeLessThanOrEqual(crop.x + crop.width + 1e-9);
          }
        }
        expect(block.topYIn).toBeGreaterThanOrEqual(crop.y);
        expect(block.bottomYIn).toBeLessThanOrEqual(crop.y + crop.height + 1e-9);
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
