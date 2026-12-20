import type { TraceStyle } from '../engine/index.ts';
import { OUTLINE_STROKE_MULT, outlineGlyphGeometry } from '../lib/traceGlyphs.ts';

/** Same 96 units/inch as SheetSvg (kept local to avoid a circular import). */
const UNITS_PER_INCH = 96;
const u = (inches: number) => inches * UNITS_PER_INCH;

/**
 * Dot Trail renders ~75-80% as tall as Andika at equal font-size (Phase 0), so the dotted trace
 * glyph is sized independently (unchanged from Phase 1).
 */
export const DOTTED_TRACE_FONT_SIZE_MULT = 1.85;

export interface TraceGlyphProps {
  char: string;
  boxXIn: number;
  boxWidthIn: number;
  baselineYIn: number;
  xHeightIn: number;
  traceStyle: TraceStyle;
  startDotsOn: boolean;
}

/**
 * One trace letter inside its box:
 *   - 'dotted': Dot Trail dotted font (Phase 1 style).
 *   - 'outline': Custom rounded-tube vector outline (+ optional start dots) for a-z, A-Z, 0-9,
 *     with hollow Andika Bold fallback for punctuation/unlisted characters.
 */
export function TraceGlyph({
  char,
  boxXIn,
  boxWidthIn,
  baselineYIn,
  xHeightIn,
  traceStyle,
  startDotsOn,
}: TraceGlyphProps) {
  if (traceStyle === 'dotted') {
    return (
      <text
        x={u(boxXIn + boxWidthIn / 2)}
        y={u(baselineYIn)}
        textAnchor="middle"
        fontFamily="'Dot Trail', sans-serif"
        fontSize={u(xHeightIn * DOTTED_TRACE_FONT_SIZE_MULT)}
        fill="#333333"
        stroke="none"
        style={{ userSelect: 'none' }}
      >
        {char}
      </text>
    );
  }

  const g = outlineGlyphGeometry(char, boxXIn, boxWidthIn, baselineYIn, xHeightIn);

  if (g.glyph) {
    const scaleY = u(g.unitToIn);
    const scaleX = scaleY * g.scaleX;
    const outerStrokeUnits = g.outerWidthIn / g.unitToIn;
    const innerStrokeUnits = g.innerWidthIn / g.unitToIn;
    const outlineIn = (g.outerWidthIn - g.innerWidthIn) / 2;

    return (
      <g>
        <g transform={`translate(${u(g.originXIn)} ${u(g.baselineYIn)}) scale(${scaleX} ${scaleY})`}>
          {/* Pass 1: outer black tube */}
          {g.glyph.paths.map((d, i) => (
            <path
              key={`o-${i}`}
              d={d}
              fill="none"
              stroke="#000000"
              strokeWidth={outerStrokeUnits}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {/* Pass 2: inner white channel (merges overlapping strokes cleanly) */}
          {g.glyph.paths.map((d, i) => (
            <path
              key={`i-${i}`}
              d={d}
              fill="none"
              stroke="#ffffff"
              strokeWidth={innerStrokeUnits}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </g>

        {/* For i/j when start dots are off, still render a hollow tittle matching the tube outline. */}
        {!startDotsOn && g.tittle && (
          <circle
            cx={u(g.tittle.xIn)}
            cy={u(g.tittle.yIn)}
            r={u(g.outerWidthIn / 2 - outlineIn / 2)}
            fill="#ffffff"
            stroke="#000000"
            strokeWidth={u(outlineIn)}
          />
        )}

        {/* Pass 3: solid black start dots sitting inside the white channel */}
        {startDotsOn &&
          g.dots.map((d, i) => (
            <circle
              key={`d-${i}`}
              cx={u(d.xIn)}
              cy={u(d.yIn)}
              r={u(g.dotRadiusIn)}
              fill="#000000"
              stroke="none"
            />
          ))}
      </g>
    );
  }

  // Fallback for punctuation / symbols: hollow Andika Bold outline
  const outlineIn = Math.max(1.1 / 72, OUTLINE_STROKE_MULT * xHeightIn);
  return (
    <text
      x={u(boxXIn + boxWidthIn / 2)}
      y={u(baselineYIn)}
      textAnchor="middle"
      fontFamily="'Andika', sans-serif"
      fontWeight={700}
      fontSize={u(g.fontSizeIn)}
      fill="#ffffff"
      stroke="#000000"
      strokeWidth={u(outlineIn * 2)}
      paintOrder="stroke"
      strokeLinejoin="round"
      style={{ userSelect: 'none' }}
    >
      {char}
    </text>
  );
}
