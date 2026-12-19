import type { BoxGlyph, PageLayout, SheetRow, SheetSettings, WordLayout } from '../engine/index.ts';

export interface SheetSvgProps {
  page: PageLayout;
  settings: SheetSettings;
  peekActive?: boolean;
  className?: string;
}

/**
 * Independent font-size multipliers relative to x-height H (in inches).
 * Verified in Phase 0: Dot Trail v1.000 renders ~75-80% as tall as Andika v7.000
 * at equal CSS font-size, so trace glyphs are sized independently to fit the
 * physical inch boxes cleanly.
 */
export const TRACE_FONT_SIZE_MULT = 1.85;
export const MODEL_FONT_SIZE_MULT = 1.05;

function renderBox(
  box: BoxGlyph,
  baselineY: number,
  strokeWidthIn: number,
  mode: SheetRow['mode'],
  xHeightIn: number,
  key: string,
) {
  const y = baselineY + box.topOffsetIn;
  const height = box.bottomOffsetIn - box.topOffsetIn;
  const centerX = box.xIn + box.widthIn / 2;
  const traceFontSize = xHeightIn * TRACE_FONT_SIZE_MULT;

  // For punct-high / mid / punct-low, baseline-aligned trace glyphs sit at the
  // natural font baseline (which already positions apostrophe high and period low).
  const showTraceGlyph = mode === 'trace' && !box.omitTraceGlyph;

  return (
    <g key={key}>
      <rect
        x={box.xIn}
        y={y}
        width={box.widthIn}
        height={height}
        fill="#ffffff"
        stroke="#111111"
        strokeWidth={strokeWidthIn}
        shapeRendering="geometricPrecision"
      />
      {showTraceGlyph && (
        <text
          x={centerX}
          y={baselineY}
          textAnchor="middle"
          fontFamily="'Dot Trail', sans-serif"
          fontSize={traceFontSize}
          fill="#222222"
          style={{ userSelect: 'none' }}
        >
          {box.char}
        </text>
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
  const modelFontSize = H * MODEL_FONT_SIZE_MULT * settings.modelFontScale;
  const wordCenterX = word.xIn + word.widthIn / 2;

  return (
    <g key={wordKey}>
      {row.mode === 'copy' && row.modelBaselineYIn !== null && (
        <text
          x={wordCenterX}
          y={row.modelBaselineYIn}
          textAnchor="middle"
          fontFamily="'Andika', sans-serif"
          fontSize={modelFontSize}
          fill="#111111"
        >
          {word.text}
        </text>
      )}

      {row.mode === 'boxes' && peekActive && (
        <g className="no-print">
          <rect
            x={word.xIn}
            y={row.baselineYIn - 1.6 * H - 0.52 * H}
            width={Math.max(word.widthIn, 0.45)}
            height={0.44 * H}
            rx={0.05}
            fill="#e2e8f0"
            fillOpacity={0.92}
          />
          <text
            x={wordCenterX}
            y={row.baselineYIn - 1.6 * H - 0.16 * H}
            textAnchor="middle"
            fontFamily="'Andika', sans-serif"
            fontSize={H * 0.72}
            fill="#0f172a"
          >
            {word.text}
          </text>
        </g>
      )}

      {word.boxes.map((box, bIdx) =>
        renderBox(box, row.baselineYIn, strokeWidthIn, row.mode, H, `${wordKey}-b${bIdx}`),
      )}

      {word.continuationAfter && (
        <line
          x1={word.xIn + word.widthIn + 0.05 * H}
          y1={row.baselineYIn - 0.5 * H}
          x2={word.xIn + word.widthIn + 0.22 * H}
          y2={row.baselineYIn - 0.5 * H}
          stroke="#111111"
          strokeWidth={strokeWidthIn * 1.1}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

export function SheetSvg({ page, settings, peekActive = false, className }: SheetSvgProps) {
  const strokeWidthIn = settings.borderWeightPt / 72;
  const H = settings.xHeightIn;
  const dotRadiusIn = Math.max(0.035, Math.min(0.065, 0.11 * H));

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={`${page.widthIn}in`}
      height={`${page.heightIn}in`}
      viewBox={`0 0 ${page.widthIn} ${page.heightIn}`}
      className={className}
      role="img"
      aria-label={`Handwriting sheet page ${page.pageIndex + 1}`}
    >
      <rect x={0} y={0} width={page.widthIn} height={page.heightIn} fill="#ffffff" />

      {page.header && (
        <g>
          {page.header.title && (
            <text
              x={page.marginIn}
              y={page.header.topYIn + 0.22}
              fontFamily="'Andika', sans-serif"
              fontSize={0.22}
              fill="#111111"
            >
              {page.header.title}
            </text>
          )}
          {page.header.showNameDate && (
            <g>
              <text
                x={page.marginIn}
                y={page.header.bottomYIn - 0.08}
                fontFamily="'Andika', sans-serif"
                fontSize={0.18}
                fill="#111111"
              >
                Name:
              </text>
              <line
                x1={page.marginIn + 0.65}
                y1={page.header.bottomYIn - 0.05}
                x2={page.widthIn - page.marginIn - 2.35}
                y2={page.header.bottomYIn - 0.05}
                stroke="#333333"
                strokeWidth={0.015}
              />
              <text
                x={page.widthIn - page.marginIn - 2.15}
                y={page.header.bottomYIn - 0.08}
                fontFamily="'Andika', sans-serif"
                fontSize={0.18}
                fill="#111111"
              >
                Date:
              </text>
              <line
                x1={page.widthIn - page.marginIn - 1.62}
                y1={page.header.bottomYIn - 0.05}
                x2={page.widthIn - page.marginIn}
                y2={page.header.bottomYIn - 0.05}
                stroke="#333333"
                strokeWidth={0.015}
              />
            </g>
          )}
        </g>
      )}

      {page.blocks.map((block, blockIdx) => (
        <g key={`blk-${blockIdx}`}>
          {block.rows.map((row, rowIdx) => (
            <g key={`blk-${blockIdx}-row-${rowIdx}`}>
              {settings.showBaseline && (
                <line
                  x1={page.marginIn}
                  y1={row.baselineYIn}
                  x2={page.widthIn - page.marginIn}
                  y2={row.baselineYIn}
                  stroke="#888888"
                  strokeWidth={0.012}
                  strokeDasharray="0.06 0.06"
                />
              )}

              {settings.showStartMarker &&
                row.startMarkerXIn !== null &&
                row.startMarkerYIn !== null && (
                  <circle
                    cx={row.startMarkerXIn}
                    cy={row.startMarkerYIn}
                    r={dotRadiusIn}
                    fill="#111111"
                  />
                )}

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
