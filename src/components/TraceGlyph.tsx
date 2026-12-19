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

/** One trace letter inside its box: hollow Andika Bold outline (+ start dots) or Dot Trail. */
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
  // Bold outline: 0.06 × H (~1.7 pt at Medium), never thinner than 1.2 pt.
  const outlineIn = Math.max(1.2 / 72, OUTLINE_STROKE_MULT * xHeightIn);
  const textProps = {
    fontFamily: "'Andika', sans-serif",
    fontWeight: 700,
    fontSize: u(g.fontSizeIn),
    fill: '#ffffff',
    stroke: '#000000',
    // Stroke at 2× under the white fill: the visible outline is outlineIn wide and the internal
    // lines where Andika contours overlap (k, K, M, N, R, X, Y, f, t) are hidden by the fill.
    strokeWidth: u(outlineIn * 2),
    paintOrder: 'stroke' as const,
    strokeLinejoin: 'round' as const,
    style: { userSelect: 'none' as const },
  };

  return (
    <g>
      {g.measured ? (
        <text
          transform={`translate(${u(g.originXIn)} ${u(baselineYIn)}) scale(${g.scaleX} 1)`}
          x={0}
          y={0}
          {...textProps}
        >
          {char}
        </text>
      ) : (
        <text x={u(boxXIn + boxWidthIn / 2)} y={u(baselineYIn)} textAnchor="middle" {...textProps}>
          {char}
        </text>
      )}
      {startDotsOn &&
        g.dots.map((d, i) => (
          <circle key={i} cx={u(d.xIn)} cy={u(d.yIn)} r={u(g.dotRadiusIn)} fill="#000000" stroke="none" />
        ))}
    </g>
  );
}
