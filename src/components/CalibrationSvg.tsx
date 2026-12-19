import { layoutDocument, type SheetSettings } from '../engine/index.ts';
import { MODEL_FONT_SIZE_MULT, TRACE_FONT_SIZE_MULT } from './SheetSvg.tsx';

export interface CalibrationSvgProps {
  settings: SheetSettings;
  className?: string;
}

export function CalibrationSvg({ settings, className }: CalibrationSvgProps) {
  const widthIn = 8.5;
  const heightIn = 11.0;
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
      width={`${widthIn}in`}
      height={`${heightIn}in`}
      viewBox={`0 0 ${widthIn} ${heightIn}`}
      className={className}
      role="img"
      aria-label="Print calibration sheet with 1-inch square and 6-inch ruler"
    >
      <rect x={0} y={0} width={widthIn} height={heightIn} fill="#ffffff" />

      <text x={0.75} y={0.95} fontFamily="'Andika', sans-serif" fontSize={0.26} fill="#111111">
        Print Scale Calibration Page
      </text>
      <text x={0.75} y={1.25} fontFamily="'Andika', sans-serif" fontSize={0.14} fill="#333333">
        In the print dialog, set Scale to Actual size (not Fit to printable area). Measure with a physical ruler.
      </text>

      {/* 1.000-inch calibration square */}
      <g>
        <rect
          x={0.75}
          y={1.65}
          width={1.0}
          height={1.0}
          fill="#ffffff"
          stroke="#111111"
          strokeWidth={0.02}
        />
        <line x1={0.75} y1={2.15} x2={1.75} y2={2.15} stroke="#888888" strokeWidth={0.01} strokeDasharray="0.04 0.04" />
        <line x1={1.25} y1={1.65} x2={1.25} y2={2.65} stroke="#888888" strokeWidth={0.01} strokeDasharray="0.04 0.04" />
        <text x={1.25} y={2.12} textAnchor="middle" fontFamily="'Andika', sans-serif" fontSize={0.13} fill="#111111">
          1.00 in
        </text>
        <text x={1.25} y={2.3} textAnchor="middle" fontFamily="'Andika', sans-serif" fontSize={0.13} fill="#111111">
          × 1.00 in
        </text>

        <text x={2.05} y={1.98} fontFamily="'Andika', sans-serif" fontSize={0.15} fill="#111111">
          1-Inch Calibration Square
        </text>
        <text x={2.05} y={2.22} fontFamily="'Andika', sans-serif" fontSize={0.13} fill="#333333">
          Both sides must measure exactly 1.00 inch (25.4 mm).
        </text>
        <text x={2.05} y={2.44} fontFamily="'Andika', sans-serif" fontSize={0.13} fill="#333333">
          If smaller or larger, set Scale to Actual size (100%) in the print dialog.
        </text>
      </g>

      {/* 6.000-inch ruler */}
      <g>
        <text x={0.75} y={3.25} fontFamily="'Andika', sans-serif" fontSize={0.15} fill="#111111">
          6-Inch Ruler (1/4-inch ticks)
        </text>
        <line x1={0.75} y1={3.45} x2={6.75} y2={3.45} stroke="#111111" strokeWidth={0.02} />
        {ticks.map((t, idx) => (
          <g key={idx}>
            <line
              x1={t.x}
              y1={3.45}
              x2={t.x}
              y2={3.45 + t.len}
              stroke="#111111"
              strokeWidth={t.label ? 0.02 : 0.012}
            />
            {t.label && (
              <text
                x={t.x}
                y={3.96}
                textAnchor="middle"
                fontFamily="'Andika', sans-serif"
                fontSize={0.14}
                fill="#111111"
              >
                {t.label}&quot;
              </text>
            )}
          </g>
        ))}
      </g>

      {/* Sample row at current x-height */}
      <g>
        <text x={0.75} y={4.75} fontFamily="'Andika', sans-serif" fontSize={0.15} fill="#111111">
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
                  x1={0.75}
                  y1={baselineY}
                  x2={7.75}
                  y2={baselineY}
                  stroke="#888888"
                  strokeWidth={0.012}
                  strokeDasharray="0.06 0.06"
                />
                {row.words.map((word, wIdx) => (
                  <g key={wIdx}>
                    {row.mode === 'copy' && modelBaselineY !== null && (
                      <text
                        x={word.xIn + word.widthIn / 2}
                        y={modelBaselineY}
                        textAnchor="middle"
                        fontFamily="'Andika', sans-serif"
                        fontSize={H * MODEL_FONT_SIZE_MULT * settings.modelFontScale}
                        fill="#111111"
                      >
                        {word.text}
                      </text>
                    )}
                    {word.boxes.map((box, bIdx) => (
                      <g key={bIdx}>
                        <rect
                          x={box.xIn}
                          y={baselineY + box.topOffsetIn}
                          width={box.widthIn}
                          height={box.bottomOffsetIn - box.topOffsetIn}
                          fill="#ffffff"
                          stroke="#111111"
                          strokeWidth={strokeWidthIn}
                        />
                        {row.mode === 'trace' && !box.omitTraceGlyph && (
                          <text
                            x={box.xIn + box.widthIn / 2}
                            y={baselineY}
                            textAnchor="middle"
                            fontFamily="'Dot Trail', sans-serif"
                            fontSize={H * TRACE_FONT_SIZE_MULT}
                            fill="#222222"
                          >
                            {box.char}
                          </text>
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
