import type { LayoutOptions, SheetSettings } from '../engine/index.ts';

/**
 * iOS/iPadOS AirPrint print geometry (Phase 3, measured on Nick's iPad + Epson ET-2800, 2026-12-19).
 *
 * iOS WebKit ignores `@page size`/margins and rescales the printed page. Measurements:
 *   - 8.5 × 11 in page → 0.88 (calibration square 7/8 in, 6 in ruler 5 5/16 in)
 *   - former /?printprobe diagnostic pages (removed after sign-off): 8.5 wide → 0.88; 7.5 × 11 and 7.5 × 9.5 → 1.00
 *   - app calibration 7.1 × 9.0 in (build ef0dbf0) → square 17/16 in
 *   - app calibration 7.5 × 9.0 in (batch 7, f6c6daf+) → square 17/16 in again
 * The last two rule out "scale = 7.5 in / page width" (batch 7's model): at 9.0 in tall the app
 * print comes out 17/16 bigger whether the page is 7.1 or 7.5 in wide. Pages ~9.3 in tall or more
 * can spill onto an extra sheet; 9.0 in tall prints on one sheet.
 *
 * Batch 8 (empirical): every iPad printed page keeps the outer size that measured 17/16 on
 * Nick's iPad (~7.06 × 9.0 in, ≈ the ef0dbf0 page) and draws its content at 16/17, so iOS's 17/16
 * brings it back to true size. The region shown is IOS_PRINT_REGION_WIDTH_IN wide in page inches.
 * Box sizes never change; only how many words fit per line/page, and the preview paginates
 * identically. VERIFIED on paper (Nick, 2026-12-19, build 1266cac+): calibration square 1.00 in,
 * 6 in ruler 6 in. This factor is this printer + iOS combination; calibration is per printer (SPEC).
 */
/** iOS enlarges the app's ~7.1 × 9.0 in printed page by this factor (measured twice, 17/16 in). */
export const IOS_MEASURED_ENLARGEMENT = 17 / 16;
/** Content is drawn at this scale so the printed result is true size. */
export const IOS_PRINT_OUTPUT_SCALE = 1 / IOS_MEASURED_ENLARGEMENT;
/** Printed SVG height on iPad (the height that measured 17/16 and prints on one sheet). */
export const IOS_PRINT_MAX_HEIGHT_IN = 9.0;
/** Width of the page region printed on iPad, in page inches. */
export const IOS_PRINT_REGION_WIDTH_IN = 7.5;
/** Height of the page region printed on iPad, in page inches (9.0 × 17/16 = 9.5625). */
export const IOS_PRINT_REGION_HEIGHT_IN = IOS_PRINT_MAX_HEIGHT_IN * IOS_MEASURED_ENLARGEMENT;

/** Minimum left/right layout margin on iPad (portrait): content 7.4 in wide inside the 7.5 in region. */
export const IOS_PRINT_MARGIN_IN = 0.55;

/** Minimum top/bottom layout margin on iPad (portrait): content 8.9 in tall inside the region. */
export const IOS_PRINT_MARGIN_Y_IN = 1.05;

export interface CropRectIn {
  /** Region of the page to print, in page inches. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Printed SVG size = region × outputScale (default 1). */
  outputScale?: number;
}

/** Layout settings for iPad: same settings, side margins raised to at least IOS_PRINT_MARGIN_IN. */
export function iosLayoutSettings(settings: SheetSettings): SheetSettings {
  if (settings.marginIn >= IOS_PRINT_MARGIN_IN) return settings;
  return { ...settings, marginIn: IOS_PRINT_MARGIN_IN };
}

/** Layout options for iPad: top/bottom margins raised to at least IOS_PRINT_MARGIN_Y_IN. */
export function iosLayoutOptions(settings: SheetSettings): Required<LayoutOptions> {
  return { marginYIn: Math.max(settings.marginIn, IOS_PRINT_MARGIN_Y_IN) };
}

/** Printed region of one sheet page on iPad: the fixed iPad region, centered on the page. */
export function sheetPrintCrop(page: { widthIn: number; heightIn: number }): CropRectIn {
  return {
    x: (page.widthIn - IOS_PRINT_REGION_WIDTH_IN) / 2,
    y: (page.heightIn - IOS_PRINT_REGION_HEIGHT_IN) / 2,
    width: IOS_PRINT_REGION_WIDTH_IN,
    height: IOS_PRINT_REGION_HEIGHT_IN,
    outputScale: IOS_PRINT_OUTPUT_SCALE,
  };
}

/** Calibration page content spans x 0.75–7.75 in, y ~0.7–9 in. */
export const CALIBRATION_PRINT_CROP_IN: CropRectIn = {
  x: 0.5,
  y: 0.6,
  width: IOS_PRINT_REGION_WIDTH_IN,
  height: IOS_PRINT_REGION_HEIGHT_IN,
  outputScale: IOS_PRINT_OUTPUT_SCALE,
};

/** Printed SVG size (inches) of a crop. */
export function cropOutputSize(crop: CropRectIn): { width: number; height: number } {
  const s = crop.outputScale ?? 1;
  return { width: crop.width * s, height: crop.height * s };
}

/** True when the crop prints at the measured iPad page size (one sheet, true size after iOS). */
export function printsTrueSizeOnIos(crop: CropRectIn): boolean {
  const out = cropOutputSize(crop);
  return (
    Math.abs((crop.outputScale ?? 1) - IOS_PRINT_OUTPUT_SCALE) < 1e-9 &&
    out.height <= IOS_PRINT_MAX_HEIGHT_IN + 1e-9 &&
    Math.abs(out.width - 7.1) < 0.1
  );
}
