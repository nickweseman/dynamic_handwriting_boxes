import type { LayoutOptions, SheetSettings } from '../engine/index.ts';

/**
 * iOS/iPadOS AirPrint print geometry (Phase 3, measured on Nick's iPad + Epson ET-2800, 2026-12-19).
 *
 * iOS WebKit ignores `@page size`/margins and **scales the printed content to fill a fixed
 * printable width of 7.5 in, up or down**: printed scale = 7.5 in / content width.
 *   - 8.5 in wide page → 0.88 (calibration square 7/8 in, 6 in ruler 5 5/16 in)
 *   - 7.5 in wide page → 1.00 (hidden /?printprobe page, probes C and D: square 1 in, ruler 5 in)
 *   - 7.1 in wide calibration crop → 1.056 (square measured 17/16 in)
 * Height is never scaled; overflow spills onto another sheet. ~9.3 in tall flipped between 1 and
 * 2 sheets; 9.0 in tall prints on 1 sheet.
 *
 * So on iPad every printed page is an SVG exactly IOS_PRINT_WIDTH_IN wide (centered on the
 * page, so content keeps true inch size) and at most IOS_PRINT_MAX_HEIGHT_IN tall, and layout
 * uses margins that keep the content inside that window. Box sizes never change; only how many
 * words fit per line/page, and the preview paginates identically.
 *
 * The 7.5 in width is this printer + iOS combination; calibration is per printer (SPEC), so a
 * different AirPrint printer needs one calibration print.
 */
export const IOS_PRINT_WIDTH_IN = 7.5;
export const IOS_PRINT_MAX_HEIGHT_IN = 9.0;

/** Crop padding around the content box so box strokes on the edge are never clipped. */
export const IOS_CROP_PAD_IN = 0.05;

/** Minimum left/right layout margin on iPad (portrait): content 7.4 in wide inside the 7.5 in window. */
export const IOS_PRINT_MARGIN_IN = 0.55;

/** Minimum top/bottom layout margin on iPad (portrait): content 8.9 in tall, printed 9.0 in. */
export const IOS_PRINT_MARGIN_Y_IN = 1.05;

export interface CropRectIn {
  x: number;
  y: number;
  width: number;
  height: number;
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

/**
 * Printed region of one sheet page on iPad: exactly IOS_PRINT_WIDTH_IN wide, centered on the
 * page; vertically the content box plus a small stroke pad.
 */
export function sheetPrintCrop(
  page: { widthIn: number; heightIn: number },
  marginYIn: number,
): CropRectIn {
  const y = Math.max(0, marginYIn - IOS_CROP_PAD_IN);
  return {
    x: round2((page.widthIn - IOS_PRINT_WIDTH_IN) / 2),
    y,
    width: IOS_PRINT_WIDTH_IN,
    height: round2(page.heightIn - 2 * y),
  };
}

/** Calibration page content spans x 0.75–7.75 in, y ~0.7–9 in. */
export const CALIBRATION_PRINT_CROP_IN: CropRectIn = {
  x: 0.5,
  y: 0.6,
  width: IOS_PRINT_WIDTH_IN,
  height: IOS_PRINT_MAX_HEIGHT_IN,
};

/** True when iOS will print this crop at 1:1 on one sheet. */
export function printsTrueSizeOnIos(crop: CropRectIn): boolean {
  return (
    Math.abs(crop.width - IOS_PRINT_WIDTH_IN) < 1e-9 &&
    crop.height <= IOS_PRINT_MAX_HEIGHT_IN + 1e-9
  );
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
