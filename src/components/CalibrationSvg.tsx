import { layoutDocument, type SheetSettings } from '../engine/index.ts';
import { MODEL_FONT_SIZE_MULT, SVG_UNITS_PER_INCH } from './SheetSvg.tsx';
import { TraceGlyph } from './TraceGlyph.tsx';
import type { CropRectIn } from '../lib/printArea.ts';

export interface CalibrationSvgProps {
  settings: SheetSettings;
  className?: string;
  /** Print only this region (inches), at true size: iPad AirPrint path. */
  cropIn?: CropRectIn;
}

function u(inches: number): number {
  return inches * SVG_UNITS_PER_INCH;
}

export function CalibrationSvg({ settings, className, cropIn }: CalibrationSvgProps) {
  const widthIn = 8.5;
  const heightIn = 11.0;
  const frame = cropIn ?? { x: 0, y: 0, width: widthIn, height: heightIn };
  const H = settings.xHeightIn;
  const strokeWidthIn = settings.borderWeightPt / 72;

  // Generate one sample row at the user's current xHeightIn
  const sampleSettings: SheetSettings = {
    ...settings,
    orientation: 'portrait',
    marginIn: 0.75,
    showHeader: false,
    headerTitle: '',
    rowModes: ['trace', 'copy'],
  };
  const sampleDoc = layoutDocument('Many people help.', sampleSettings);
  const sampleBlock = sampleDoc.pages[0]?.blocks[0];
  const sampleOffsetY = sampleBlock ? 5.2 - sampleBlock.topYIn : 0;

  // Build 6-inch ruler ticks (every 1/4 inch)
  const ticks: Array<{ x: number; len: number; label?: string }> = [];
  for (let q = 0; q <= 24; q++) {
    const x = 0.75 + q * 0.25;
    if (q % 4 === 0) {
      ticks.push({ x, len: 0.32, label: String(q / 4) });
    } else if (q % 2 === 0) {
      ticks.push({ x, len: 0.22 });
    } else {
      ticks.push({ x, len: 0.13 });
    }
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={`${frame.width * (cropIn?.outputScale ?? 1)}in`}
      height={`${frame.height * (cropIn?.outputScale ?? 1)}in`}
      viewBox={`${u(frame.x)} ${u(frame.y)} ${u(frame.width)} ${u(frame.height)}`}
      className={className}
      role="img"
      aria-label="Print calibration sheet with 1-inch square and 6-inch ruler"
    >
      <rect x={0} y={0} width={u(widthIn)} height={u(heightIn)} fill="#ffffff" />

      <text
        x={u(0.75)}
        y={u(0.95)}
        fontFamily="'Andika', sans-serif"
        fontWeight={700}
        fontSize={u(0.26)}
        fill="#000000"
        stroke="none"
      >
        Print Scale Calibration Page
      </text>
      <text
        x={u(0.75)}
        y={u(1.25)}
        fontFamily="'Andika', sans-serif"
        fontSize={u(0.14)}
        fill="#000000"
        stroke="none"
      >
        In the print dialog, set Scale to Actual size (not Fit to printable area). Measure with a physical ruler.
      </text>

      {/* 1.000-inch calibration square */}
      <g>
        <rect
          x={u(0.75)}
          y={u(1.65)}
          width={u(1.0)}
          height={u(1.0)}
          fill="#ffffff"
          stroke="#000000"
          strokeWidth={u(0.02)}
        />
        <line
          x1={u(0.75)}
          y1={u(2.15)}
          x2={u(1.75)}
          y2={u(2.15)}
          stroke="#888888"
          strokeWidth={u(0.01)}
          strokeDasharray={`${u(0.04)} ${u(0.04)}`}
        />
        <line
          x1={u(1.25)}
          y1={u(1.65)}
          x2={u(1.25)}
          y2={u(2.65)}
          stroke="#888888"
          strokeWidth={u(0.01)}
          strokeDasharray={`${u(0.04)} ${u(0.04)}`}
        />
        <text
          x={u(1.25)}
          y={u(2.12)}
          textAnchor="middle"
          fontFamily="'Andika', sans-serif"
          fontWeight={700}
          fontSize={u(0.13)}
          fill="#000000"
          stroke="none"
        >
          1.00 in
        </text>
        <text
          x={u(1.25)}
          y={u(2.3)}
          textAnchor="middle"
          fontFamily="'Andika', sans-serif"
          fontWeight={700}
          fontSize={u(0.13)}
          fill="#000000"
          stroke="none"
        >
          × 1.00 in
        </text>

        <text
          x={u(2.05)}
          y={u(1.98)}
          fontFamily="'Andika', sans-serif"
          fontWeight={700}
          fontSize={u(0.15)}
          fill="#000000"
          stroke="none"
        >
          1-Inch Calibration Square
        </text>
        <text
          x={u(2.05)}
          y={u(2.22)}
          fontFamily="'Andika', sans-serif"
          fontSize={u(0.13)}
          fill="#000000"
          stroke="none"
        >
          Both sides must measure exactly 1.00 inch (25.4 mm).
        </text>
        <text
          x={u(2.05)}
          y={u(2.44)}
          fontFamily="'Andika', sans-serif"
          fontSize={u(0.13)}
          fill="#000000"
          stroke="none"
        >
          If smaller or larger, set Scale to Actual size (100%) in the print dialog.
        </text>
      </g>

      {/* 6.000-inch ruler */}
      <g>
        <text
          x={u(0.75)}
          y={u(3.25)}
          fontFamily="'Andika', sans-serif"
          fontWeight={700}
          fontSize={u(0.15)}
          fill="#000000"
          stroke="none"
        >
          6-Inch Ruler (1/4-inch ticks)
        </text>
        <line x1={u(0.75)} y1={u(3.45)} x2={u(6.75)} y2={u(3.45)} stroke="#000000" strokeWidth={u(0.02)} />
        {ticks.map((t, idx) => (
          <g key={idx}>
            <line
              x1={u(t.x)}
              y1={u(3.45)}
              x2={u(t.x)}
              y2={u(3.45 + t.len)}
              stroke="#000000"
              strokeWidth={u(t.label ? 0.02 : 0.012)}
            />
            {t.label && (
              <text
                x={u(t.x)}
                y={u(3.96)}
                textAnchor="middle"
                fontFamily="'Andika', sans-serif"
                fontWeight={700}
                fontSize={u(0.14)}
                fill="#000000"
                stroke="none"
              >
                {t.label}&quot;
              </text>
            )}
          </g>
        ))}
      </g>

      {/* Sample row at current x-height */}
      <g>
        <text
          x={u(0.75)}
          y={u(4.75)}
          fontFamily="'Andika', sans-serif"
          fontWeight={700}
          fontSize={u(0.15)}
          fill="#000000"
          stroke="none"
        >
          Sample Row at Current Size: x-height = {H.toFixed(2)} in (tall box = {(1.6 * H).toFixed(2)} in)
        </text>
        {sampleBlock &&
          sampleBlock.rows.map((row, rIdx) => {
            const baselineY = row.baselineYIn + sampleOffsetY;
            const modelBaselineY =
              row.modelBaselineYIn !== null ? row.modelBaselineYIn + sampleOffsetY : null;
            return (
              <g key={rIdx}>
                <line
                  x1={u(0.75)}
                  y1={u(baselineY)}
                  x2={u(7.75)}
                  y2={u(baselineY)}
                  stroke="#888888"
                  strokeWidth={u(0.012)}
                  strokeDasharray={`${u(0.06)} ${u(0.06)}`}
                />
                {row.words.map((word, wIdx) => (
                  <g key={wIdx}>
                    {row.mode === 'copy' && modelBaselineY !== null && (
                      <text
                        x={u(word.xIn + word.widthIn / 2)}
                        y={u(modelBaselineY)}
                        textAnchor="middle"
                        fontFamily="'Andika', sans-serif"
                        fontWeight={700}
                        fontSize={u(H * MODEL_FONT_SIZE_MULT * settings.modelFontScale)}
                        fill="#000000"
                        stroke="none"
                        textRendering="geometricPrecision"
                      >
                        {word.text}
                      </text>
                    )}
                    {word.boxes.map((box, bIdx) => (
                      <g key={bIdx}>
                        {row.mode !== 'trace' && (
                          <rect
                            x={u(box.xIn)}
                          y={u(baselineY + box.topOffsetIn)}
                          width={u(box.widthIn)}
                          height={u(box.bottomOffsetIn - box.topOffsetIn)}
                          fill="#ffffff"
                          stroke="#000000"
                            strokeWidth={u(strokeWidthIn)}
                          />
                        )}
                        {row.mode === 'trace' && !box.omitTraceGlyph && (
                          <TraceGlyph
                            char={box.char}
                            boxXIn={box.xIn}
                            boxWidthIn={box.widthIn}
                            baselineYIn={baselineY}
                            xHeightIn={H}
                            traceStyle={settings.traceStyle}
                            startDotsOn={settings.startDotsOn}
                          />
                        )}
                      </g>
                    ))}
                  </g>
                ))}
              </g>
            );
          })}
      </g>
    </svg>
  );
}
