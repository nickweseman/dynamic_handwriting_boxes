import type { LayoutOptions, SheetSettings } from '../engine/index.ts';

/**
 * iOS/iPadOS AirPrint print geometry (Phase 3, measured on Nick's iPad + Epson ET-2800, 2026-12-19).
 *
 * iOS WebKit ignores `@page size`/margins and lays pages into its own printable area:
 * - width: an SVG page 8.5 in wide was uniformly shrunk to ~0.88 (calibration square 7/8 in);
 *   7.5 in wide printed at exactly 1.00 (hidden /?printprobe page, probes C and D).
 * - height never shrinks; overflow spills onto another sheet. The limit sits near 9.3 in and is
 *   not stable: 9.5 in → blank 2nd sheet; 9.3 in → 1 sheet once, then 2 sheets (calibration and
 *   sheet) on later prints. So printed pages target 9.0 in tall for real headroom.
 * On iPad each printed page is cropped to its content box (iOS supplies the paper margins) and
 * layout uses wider margins so the content box fits. Box sizes never change; only how many
 * words fit per line/page, and the preview paginates identically.
 */
export const IOS_MEASURED_PRINT_AREA_IN = { width: 7.5, height: 9.3 } as const;

/** Target area for printed pages on iPad (width measured true-size; height with headroom). */
export const IOS_SAFE_PRINT_AREA_IN = { width: 7.5, height: 9.0 } as const;

/** Crop padding around the content box so box strokes on the edge are never clipped. */
export const IOS_CROP_PAD_IN = 0.05;

/** Minimum left/right layout margin on iPad: content 6.9 in wide, printed crop 7.0 in. */
export const IOS_PRINT_MARGIN_IN = 0.8;

/** Minimum top/bottom layout margin on iPad (portrait): content 8.9 in tall, printed crop 9.0 in. */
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

/** Printed region of one sheet page on iPad: its content box plus a small stroke pad. */
export function sheetPrintCrop(
  page: { widthIn: number; heightIn: number },
  marginXIn: number,
  marginYIn: number = marginXIn,
): CropRectIn {
  const x = Math.max(0, marginXIn - IOS_CROP_PAD_IN);
  const y = Math.max(0, marginYIn - IOS_CROP_PAD_IN);
  return {
    x,
    y,
    width: round2(page.widthIn - 2 * x),
    height: round2(page.heightIn - 2 * y),
  };
}

/** Calibration page content spans x 0.75–7.75 in, y ~0.7–9 in. */
export const CALIBRATION_PRINT_CROP_IN: CropRectIn = { x: 0.7, y: 0.6, width: 7.1, height: 9.0 };

export function fitsIosPrintArea(crop: CropRectIn): boolean {
  return (
    crop.width <= IOS_SAFE_PRINT_AREA_IN.width + 1e-9 &&
    crop.height <= IOS_SAFE_PRINT_AREA_IN.height + 1e-9
  );
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
