import {
  ASCENDER_MULT,
  type BoxGlyph,
  type PageLayout,
  type SheetRow,
  type SheetSettings,
  type TraceStyle,
  type WordLayout,
} from '../engine/index.ts';
import { TraceGlyph } from './TraceGlyph.tsx';
import { ModelLetters } from './ModelLetters.tsx';
import { guideLineHeightsIn } from '../lib/traceGlyphs.ts';
import type { CropRectIn } from '../lib/printArea.ts';

export interface SheetSvgProps {
  page: PageLayout;
  settings: SheetSettings;
  peekActive?: boolean;
  className?: string;
  /** Print only this region (inches), at true size: iPad AirPrint path. */
  cropIn?: CropRectIn;
}

/**
 * Internal SVG user units per physical inch.
 * Keeping width/height in inches ("8.5in" x "11in") while scaling the viewBox
 * by 96 units/inch ensures Chromium/Edge's Skia PDF print pipeline receives
 * normal font sizes (~30-90 user units) rather than sub-1px sizes (< 1.0),
 * preventing DirectWrite/Skia print thinning of SVG text.
 */
export const SVG_UNITS_PER_INCH = 96;


function u(inches: number): number {
  return inches * SVG_UNITS_PER_INCH;
}

function renderBox(
  box: BoxGlyph,
  baselineY: number,
  strokeWidthIn: number,
  mode: SheetRow['mode'],
  xHeightIn: number,
  traceStyle: TraceStyle,
  startDotsOn: boolean,
  key: string,
) {
  const y = baselineY + box.topOffsetIn;
  const height = box.bottomOffsetIn - box.topOffsetIn;

  // For punct-high / mid / punct-low, baseline-aligned trace glyphs sit at the
  // natural font baseline (which already positions apostrophe high and period low).
  const showTraceGlyph = mode === 'trace' && !box.omitTraceGlyph;

  return (
    <g key={key}>
      {/* Trace rows show only the letters (Nick, 2026-12-19); boxes are for the Copy row. */}
      {mode !== 'trace' && (
        <rect
        x={u(box.xIn)}
        y={u(y)}
        width={u(box.widthIn)}
        height={u(height)}
        fill="#ffffff"
        stroke="#000000"
        strokeWidth={u(strokeWidthIn)}
        shapeRendering="geometricPrecision"
        />
      )}
      {showTraceGlyph && (
        <TraceGlyph
          char={box.char}
          boxXIn={box.xIn}
          boxWidthIn={box.widthIn}
          baselineYIn={baselineY}
          xHeightIn={xHeightIn}
          traceStyle={traceStyle}
          startDotsOn={startDotsOn}
        />
      )}
    </g>
  );
}

function renderWord(
  word: WordLayout,
  row: SheetRow,
  strokeWidthIn: number,
  settings: SheetSettings,
  peekActive: boolean,
  wordKey: string,
) {
  const H = settings.xHeightIn;
  const wordCenterX = word.xIn + word.widthIn / 2;

  return (
    <g key={wordKey}>
      {row.mode === 'copy' && row.modelBaselineYIn !== null && (
        <ModelLetters
          boxes={word.boxes}
          baselineYIn={row.modelBaselineYIn}
          xHeightIn={H}
          modelFontScale={settings.modelFontScale}
        />
      )}

      {row.mode === 'boxes' && peekActive && (
        <g className="no-print">
          <rect
            x={u(word.xIn)}
            y={u(row.baselineYIn - ASCENDER_MULT * H - 0.52 * H)}
            width={u(Math.max(word.widthIn, 0.45))}
            height={u(0.44 * H)}
            rx={u(0.05)}
            fill="#e2e8f0"
            fillOpacity={0.92}
          />
          <text
            x={u(wordCenterX)}
            y={u(row.baselineYIn - ASCENDER_MULT * H - 0.16 * H)}
            textAnchor="middle"
            fontFamily="'Andika', sans-serif"
            fontWeight={700}
            fontSize={u(H * 0.72)}
            fill="#000000"
            stroke="none"
          >
            {word.text}
          </text>
        </g>
      )}

      {word.boxes.map((box, bIdx) =>
        renderBox(
          box,
          row.baselineYIn,
          strokeWidthIn,
          row.mode,
          H,
          settings.traceStyle,
          settings.startDotsOn,
          `${wordKey}-b${bIdx}`,
        ),
      )}

      {word.continuationAfter && (
        <line
          x1={u(word.xIn + word.widthIn + 0.05 * H)}
          y1={u(row.baselineYIn - 0.5 * H)}
          x2={u(word.xIn + word.widthIn + 0.22 * H)}
          y2={u(row.baselineYIn - 0.5 * H)}
          stroke="#000000"
          strokeWidth={u(strokeWidthIn * 1.1)}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

/** Dashed guide lines for one row: baseline, plus optional middle and top lines (Nick, 2026-12-20). */
export function GuideLines({
  settings,
  mode,
  baselineYIn,
  x1In,
  x2In,
}: {
  settings: SheetSettings;
  mode: SheetRow['mode'];
  baselineYIn: number;
  x1In: number;
  x2In: number;
}) {
  const { topIn, midIn } = guideLineHeightsIn(mode, settings.xHeightIn);
  const ys: number[] = [];
  if (settings.showBaseline) ys.push(baselineYIn);
  if (settings.showMidLine) ys.push(baselineYIn - midIn);
  if (settings.showTopLine) ys.push(baselineYIn - topIn);
  return (
    <g>
      {ys.map((y) => (
        <line
          key={y}
          x1={u(x1In)}
          y1={u(y)}
          x2={u(x2In)}
          y2={u(y)}
          stroke="#888888"
          strokeWidth={u(0.012)}
          strokeDasharray={`${u(0.06)} ${u(0.06)}`}
        />
      ))}
    </g>
  );
}

export function SheetSvg({ page, settings, peekActive = false, className, cropIn }: SheetSvgProps) {
  const frame = cropIn ?? { x: 0, y: 0, width: page.widthIn, height: page.heightIn };
  const strokeWidthIn = settings.borderWeightPt / 72;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={`${frame.width * (cropIn?.outputScale ?? 1)}in`}
      height={`${frame.height * (cropIn?.outputScale ?? 1)}in`}
      viewBox={`${u(frame.x)} ${u(frame.y)} ${u(frame.width)} ${u(frame.height)}`}
      className={className}
      role="img"
      aria-label={`Handwriting sheet page ${page.pageIndex + 1}`}
    >
      <rect x={0} y={0} width={u(page.widthIn)} height={u(page.heightIn)} fill="#ffffff" />

      {page.header && (
        <g>
          {page.header.title && (
            <text
              x={u(page.marginIn)}
              y={u(page.header.topYIn + 0.22)}
              fontFamily="'Andika', sans-serif"
              fontWeight={700}
              fontSize={u(0.22)}
              fill="#000000"
              stroke="none"
            >
              {page.header.title}
            </text>
          )}
          {page.header.showNameDate && (
            <g>
              <text
                x={u(page.marginIn)}
                y={u(page.header.bottomYIn - 0.08)}
                fontFamily="'Andika', sans-serif"
                fontSize={u(0.18)}
                fill="#000000"
                stroke="none"
              >
                Name:
              </text>
              <line
                x1={u(page.marginIn + 0.65)}
                y1={u(page.header.bottomYIn - 0.05)}
                x2={u(page.widthIn - page.marginIn - 2.35)}
                y2={u(page.header.bottomYIn - 0.05)}
                stroke="#000000"
                strokeWidth={u(0.015)}
              />
              <text
                x={u(page.widthIn - page.marginIn - 2.15)}
                y={u(page.header.bottomYIn - 0.08)}
                fontFamily="'Andika', sans-serif"
                fontSize={u(0.18)}
                fill="#000000"
                stroke="none"
              >
                Date:
              </text>
              <line
                x1={u(page.widthIn - page.marginIn - 1.62)}
                y1={u(page.header.bottomYIn - 0.05)}
                x2={u(page.widthIn - page.marginIn)}
                y2={u(page.header.bottomYIn - 0.05)}
                stroke="#000000"
                strokeWidth={u(0.015)}
              />
            </g>
          )}
        </g>
      )}

      {page.blocks.map((block, blockIdx) => (
        <g key={`blk-${blockIdx}`}>
          {block.rows.map((row, rowIdx) => (
            <g key={`blk-${blockIdx}-row-${rowIdx}`}>
              <GuideLines
                settings={settings}
                mode={row.mode}
                baselineYIn={row.baselineYIn}
                x1In={page.marginIn}
                x2In={page.widthIn - page.marginIn}
              />

              {row.words.map((word, wIdx) =>
                renderWord(
                  word,
                  row,
                  strokeWidthIn,
                  settings,
                  peekActive,
                  `blk-${blockIdx}-row-${rowIdx}-w-${wIdx}`,
                ),
              )}
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
