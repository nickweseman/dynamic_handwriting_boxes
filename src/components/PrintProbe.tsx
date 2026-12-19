import { useState } from 'react';

/**
 * Phase 3 diagnostic (hidden, reached only via `/?printprobe`): finds how iOS AirPrint scales
 * printed pages. Each probe is printed as its own job (WebKit shrink-to-fit is per document),
 * with a 1.00 in square and a 5 in ruler, at a different SVG page size, so measuring each tells
 * whether iOS shrinks by page height, page width, or a fixed factor. Remove once Phase 3 print
 * is fixed and signed off.
 */
const UNITS_PER_IN = 96;
const u = (inches: number) => inches * UNITS_PER_IN;

interface Probe {
  id: string;
  widthIn: number;
  heightIn: number;
}

const PROBES: Probe[] = [
  { id: 'A', widthIn: 8.5, heightIn: 11 },
  { id: 'B', widthIn: 8.5, heightIn: 9 },
  { id: 'C', widthIn: 7.5, heightIn: 11 },
  { id: 'D', widthIn: 7.5, heightIn: 9.5 },
];

function ProbeSvg({ probe, className }: { probe: Probe; className?: string }) {
  const { id, widthIn, heightIn } = probe;
  const stroke = u(1.5 / 72);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={`${widthIn}in`}
      height={`${heightIn}in`}
      viewBox={`0 0 ${u(widthIn)} ${u(heightIn)}`}
      className={className}
    >
      <rect x={0} y={0} width={u(widthIn)} height={u(heightIn)} fill="#ffffff" />
      <rect
        x={stroke / 2}
        y={stroke / 2}
        width={u(widthIn) - stroke}
        height={u(heightIn) - stroke}
        fill="none"
        stroke="#000000"
        strokeWidth={stroke}
        strokeDasharray={`${u(0.1)} ${u(0.1)}`}
      />
      <text x={u(0.75)} y={u(0.8)} fontFamily="'Andika', sans-serif" fontWeight={700} fontSize={u(0.3)} fill="#000000">
        Probe {id}: page {widthIn} × {heightIn} in
      </text>
      <rect x={u(0.75)} y={u(1.2)} width={u(1)} height={u(1)} fill="none" stroke="#000000" strokeWidth={stroke} />
      <text x={u(2)} y={u(1.8)} fontFamily="'Andika', sans-serif" fontSize={u(0.2)} fill="#000000">
        ← square should be 1.00 in
      </text>
      <line x1={u(0.75)} y1={u(3)} x2={u(5.75)} y2={u(3)} stroke="#000000" strokeWidth={stroke} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i}>
          <line x1={u(0.75 + i)} y1={u(2.8)} x2={u(0.75 + i)} y2={u(3.2)} stroke="#000000" strokeWidth={stroke} />
          <text x={u(0.75 + i)} y={u(3.5)} textAnchor="middle" fontFamily="'Andika', sans-serif" fontSize={u(0.2)} fill="#000000">
            {i}
          </text>
        </g>
      ))}
      <text x={u(0.75)} y={u(4)} fontFamily="'Andika', sans-serif" fontSize={u(0.2)} fill="#000000">
        Ruler should be 5.00 in from 0 to 5. Dashed outline = edge of the {widthIn} × {heightIn} in page.
      </text>
    </svg>
  );
}

export function PrintProbe() {
  const [active, setActive] = useState<Probe>(PROBES[0]);

  const printProbe = (probe: Probe) => {
    setActive(probe);
    requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
  };

  return (
    <>
      <style>{`@media print { @page { size: 8.5in 11in; margin: 0; } }`}</style>
      <div className="no-print mx-auto flex max-w-3xl flex-col gap-4 p-5 safe-top safe-x">
        <h1 className="text-xl font-bold">Print probe (diagnostic)</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Print each probe as its own job, then measure its square and ruler on paper.
        </p>
        <div className="grid grid-cols-2 gap-3">
          {PROBES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => printProbe(p)}
              className="min-h-14 rounded-xl px-4 text-base font-bold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              Print Probe {p.id} ({p.widthIn} × {p.heightIn} in)
            </button>
          ))}
        </div>
        <a href="/" className="text-sm underline" style={{ color: 'var(--accent)' }}>
          Back to the app
        </a>
        <footer className="pt-2 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
          Build {__BUILD_INFO__}
        </footer>
      </div>
      <div className="print-only" aria-hidden="true">
        <div className="print-page">
          <ProbeSvg probe={active} className="print-svg" />
        </div>
      </div>
    </>
  );
}
