import type { ComparePageLayout } from '../lib/compareLayout.ts';
import type { CropRectIn } from '../lib/printArea.ts';
import { GuideLines, SVG_UNITS_PER_INCH } from './SheetSvg.tsx';
import { ModelLetters } from './ModelLetters.tsx';
import { TraceGlyph } from './TraceGlyph.tsx';

export interface CompareCalibrationSvgProps {
  layout: ComparePageLayout;
  className?: string;
  /** Print only this region (inches), at true size: iPad AirPrint path. */
  cropIn?: CropRectIn;
}

function u(inches: number): number {
  return inches * SVG_UNITS_PER_INCH;
}

export function CompareCalibrationSvg({ layout, className, cropIn }: CompareCalibrationSvgProps) {
  const frame = cropIn ?? { x: 0, y: 0, width: layout.pageWidthIn, height: layout.pageHeightIn };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={`${frame.width * (cropIn?.outputScale ?? 1)}in`}
      height={`${frame.height * (cropIn?.outputScale ?? 1)}in`}
      viewBox={`${u(frame.x)} ${u(frame.y)} ${u(frame.width)} ${u(frame.height)}`}
      className={className}
      role="img"
      aria-label="Multi-line handwriting settings comparison sheet"
    >
      <rect x={0} y={0} width={u(layout.pageWidthIn)} height={u(layout.pageHeightIn)} fill="#ffffff" />

      <text
        x={u(layout.marginIn)}
        y={u(layout.titleYIn)}
        fontFamily="'Andika', sans-serif"
        fontWeight={700}
        fontSize={u(0.16)}
        fill="#000000"
        stroke="none"
      >
        Line Settings Comparison (Print at Actual Size / 100%)
      </text>

      {layout.sections.map((section, sIdx) => {
        const H = section.settings.xHeightIn;
        const strokeWidthIn = section.settings.borderWeightPt / 72;

        return (
          <g key={section.id}>
            {sIdx > 0 && (
              <line
                x1={u(layout.marginIn)}
                y1={u(section.topYIn - 0.1)}
                x2={u(layout.pageWidthIn - layout.marginIn)}
                y2={u(section.topYIn - 0.1)}
                stroke="#cccccc"
                strokeWidth={u(0.01)}
              />
            )}

            <text
              x={u(layout.marginIn)}
              y={u(section.labelYIn)}
              fontFamily="'Andika', sans-serif"
              fontWeight={700}
              fontSize={u(0.115)}
              fill="#333333"
              stroke="none"
            >
              {section.label}
            </text>

            {section.blocks.map((block, bIdx) => (
              <g key={`s${section.id}-blk${bIdx}`}>
                {block.rows.map((row, rIdx) => (
                  <g key={`s${section.id}-blk${bIdx}-r${rIdx}`}>
                    <GuideLines
                      settings={section.settings}
                      mode={row.mode}
                      baselineYIn={row.baselineYIn}
                      x1In={layout.marginIn}
                      x2In={layout.pageWidthIn - layout.marginIn}
                    />
                    {row.words.map((word, wIdx) => (
                      <g key={`w${wIdx}`}>
                        {row.mode === 'copy' && row.modelBaselineYIn !== null && (
                          <ModelLetters
                            boxes={word.boxes}
                            baselineYIn={row.modelBaselineYIn}
                            xHeightIn={H}
                            modelFontScale={section.settings.modelFontScale}
                          />
                        )}
                        {word.boxes.map((box, gIdx) => (
                          <g key={`g${gIdx}`}>
                            {row.mode !== 'trace' && (
                              <rect
                                x={u(box.xIn)}
                                y={u(row.baselineYIn + box.topOffsetIn)}
                                width={u(box.widthIn)}
                                height={u(box.bottomOffsetIn - box.topOffsetIn)}
                                fill="#ffffff"
                                stroke="#000000"
                                strokeWidth={u(strokeWidthIn)}
                                shapeRendering="geometricPrecision"
                              />
                            )}
                            {row.mode === 'trace' && !box.omitTraceGlyph && (
                              <TraceGlyph
                                char={box.char}
                                boxXIn={box.xIn}
                                boxWidthIn={box.widthIn}
                                baselineYIn={row.baselineYIn}
                                xHeightIn={H}
                                traceStyle={section.settings.traceStyle}
                                startDotsOn={section.settings.startDotsOn}
                              />
                            )}
                          </g>
                        ))}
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
                    ))}
                  </g>
                ))}
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
