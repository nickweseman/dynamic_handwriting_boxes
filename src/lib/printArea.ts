import type { SheetSettings } from '../engine/index.ts';

/**
 * iOS/iPadOS AirPrint print geometry (Phase 3, measured on Nick's iPad + Epson ET-2800 via the
 * hidden /?printprobe page, 2026-12-19).
 *
 * iOS WebKit ignores `@page size`/margins and lays pages into its own printable area:
 * - an SVG page 8.5 in wide was uniformly shrunk to ~0.88 (calibration square printed 7/8 in);
 * - an SVG page 7.5 in wide printed at exactly 1.00 (square 1 in, 5 in ruler 5 in);
 * - height never shrinks: 9.5 in fits one sheet, ~9.7 in and taller spills onto a 2nd sheet.
 * So on iPad each printed page is cropped to the content box (margins are left to iOS), sized to
 * stay inside the measured 7.5 × 9.5 in area, and layout uses wider margins so the content box
 * fits. Box sizes never change; only how many fit on a page.
 */
export const IOS_MEASURED_PRINT_AREA_IN = { width: 7.5, height: 9.5 } as const;

/** Minimum layout margin on iPad: content box 6.9 × 9.4 in (portrait). */
export const IOS_PRINT_MARGIN_IN = 0.8;

/** Crop padding around the content box so box strokes on the edge are never clipped. */
export const IOS_CROP_PAD_IN = 0.05;

export interface CropRectIn {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Layout settings for iPad: same settings, margins raised to at least IOS_PRINT_MARGIN_IN. */
export function iosLayoutSettings(settings: SheetSettings): SheetSettings {
  if (settings.marginIn >= IOS_PRINT_MARGIN_IN) return settings;
  return { ...settings, marginIn: IOS_PRINT_MARGIN_IN };
}

/** Printed region of one sheet page on iPad: its content box plus a small stroke pad. */
export function sheetPrintCrop(page: { widthIn: number; heightIn: number }, marginIn: number): CropRectIn {
  const x = Math.max(0, marginIn - IOS_CROP_PAD_IN);
  const y = Math.max(0, marginIn - IOS_CROP_PAD_IN);
  return {
    x,
    y,
    width: round2(page.widthIn - 2 * x),
    height: round2(page.heightIn - 2 * y),
  };
}

/** Calibration page content spans x 0.75–7.75 in, y ~0.7–9 in. */
export const CALIBRATION_PRINT_CROP_IN: CropRectIn = { x: 0.7, y: 0.6, width: 7.1, height: 9.5 };

export function fitsIosPrintArea(crop: CropRectIn): boolean {
  return (
    crop.width <= IOS_MEASURED_PRINT_AREA_IN.width + 1e-9 &&
    crop.height <= IOS_MEASURED_PRINT_AREA_IN.height + 1e-9
  );
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
