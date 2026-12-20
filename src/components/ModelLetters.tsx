import type { BoxGlyph } from '../engine/index.ts';
import { modelGlyphGeometry } from '../lib/traceGlyphs.ts';

/** Same 96 units/inch as SheetSvg (kept local to avoid a circular import). */
const UNITS_PER_INCH = 96;
const u = (inches: number) => inches * UNITS_PER_INCH;

export interface ModelLettersProps {
  boxes: readonly BoxGlyph[];
  baselineYIn: number;
  xHeightIn: number;
  modelFontScale: number;
}

/**
 * Copy-row model word, one solid letter centred over each box (Nick, 2026-12-20), using the same
 * vector letterforms as the trace letters. Punctuation / unlisted characters use Andika Bold,
 * still centred on their own box.
 */
export function ModelLetters({ boxes, baselineYIn, xHeightIn, modelFontScale }: ModelLettersProps) {
  return (
    <g>
      {boxes.map((box, i) => {
        const g = modelGlyphGeometry(box.char, box.xIn, box.widthIn, baselineYIn, xHeightIn, modelFontScale);
        if (!g.glyph) {
          return (
            <text
              key={i}
              x={u(box.xIn + box.widthIn / 2)}
              y={u(baselineYIn)}
              textAnchor="middle"
              fontFamily="'Andika', sans-serif"
              fontWeight={700}
              fontSize={u(g.fontSizeIn)}
              fill="#000000"
              stroke="none"
              textRendering="geometricPrecision"
            >
              {box.char}
            </text>
          );
        }
        const scaleY = u(g.unitToIn);
        return (
          <g key={i}>
            <g transform={`translate(${u(g.originXIn)} ${u(g.baselineYIn)}) scale(${scaleY * g.scaleX} ${scaleY})`}>
              {g.glyph.paths.map((d, j) => (
                <path
                  key={j}
                  d={d}
                  fill="none"
                  stroke="#000000"
                  strokeWidth={g.strokeWidthIn / g.unitToIn}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
            </g>
            {g.tittle && <circle cx={u(g.tittle.xIn)} cy={u(g.tittle.yIn)} r={u(g.tittle.rIn)} fill="#000000" />}
          </g>
        );
      })}
    </g>
  );
}
