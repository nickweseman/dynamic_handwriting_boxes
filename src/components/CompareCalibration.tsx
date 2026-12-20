import { useMemo, useState } from 'react';
import {
  ASCENDER_MULT,
  SIZE_PRESETS,
  type ModelPosition,
  type PageOrientation,
  type RowMode,
  type SheetSettings,
  type TraceStyle,
} from '../engine/index.ts';
import {
  createDefaultCompareLines,
  DEFAULT_COMPARE_TEXT,
  layoutComparePage,
  type CompareLineConfig,
} from '../lib/compareLayout.ts';
import { detectDictationPlatform } from '../lib/platform.ts';
import { sheetPrintCrop } from '../lib/printArea.ts';
import { CompareCalibrationSvg } from './CompareCalibrationSvg.tsx';

const MODE_OPTIONS: ReadonlyArray<{ id: string; label: string; rowModes: RowMode[] }> = [
  { id: 'trace-copy', label: 'Trace → Copy', rowModes: ['trace', 'copy'] },
  { id: 'trace', label: 'Trace', rowModes: ['trace'] },
  { id: 'copy', label: 'Copy', rowModes: ['copy'] },
  { id: 'boxes', label: 'Boxes', rowModes: ['boxes'] },
];

export function CompareCalibration() {
  const isIpad = useMemo(() => detectDictationPlatform() === 'ipad', []);
  const [sampleText, setSampleText] = useState(DEFAULT_COMPARE_TEXT);
  const [orientation, setOrientation] = useState<PageOrientation>('portrait');
  const [lines, setLines] = useState<CompareLineConfig[]>(() => createDefaultCompareLines());

  const layout = useMemo(
    () => layoutComparePage(sampleText, lines, orientation, isIpad),
    [sampleText, lines, orientation, isIpad],
  );

  const updateLine = (id: number, patch: Partial<SheetSettings>) => {
    setLines((prev) =>
      prev.map((line) => (line.id === id ? { ...line, settings: { ...line.settings, ...patch } } : line)),
    );
  };

  const toggleLine = (id: number, enabled: boolean) => {
    setLines((prev) => prev.map((line) => (line.id === id ? { ...line, enabled } : line)));
  };

  const handleReset = () => {
    setSampleText(DEFAULT_COMPARE_TEXT);
    setOrientation('portrait');
    setLines(createDefaultCompareLines());
  };

  const handlePrint = () => {
    // Print straight from the tap so iOS Safari does not block it.
    window.print();
  };

  const pageSizeCss = orientation === 'landscape' ? '11in 8.5in' : '8.5in 11in';

  return (
    <>
      <style>{`@media print { @page { size: ${pageSizeCss}; margin: 0; } }`}</style>

      <div className="no-print min-h-screen pb-16 safe-top safe-bottom">
        <header
          className="sticky top-0 z-30 border-b"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 py-3 safe-x">
            <div>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                Line Comparison Calibration
              </h1>
              <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                Compare up to 3 different settings on one printed page at exact physical size.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="/"
                className="flex min-h-12 items-center rounded-xl px-4 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--surface-subtle)',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                }}
              >
                Back to App
              </a>
              <button
                type="button"
                onClick={handlePrint}
                className="min-h-12 rounded-xl px-5 text-base font-bold shadow-sm"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                Print Comparison
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto flex max-w-6xl flex-col gap-5 py-5 safe-x">
          {/* Shared sample text & page options */}
          <section
            className="flex flex-col gap-3 rounded-2xl border p-4 shadow-sm sm:flex-row sm:items-end sm:justify-between"
            style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
          >
            <div className="flex-1">
              <label htmlFor="compare-text" className="mb-1 block text-sm font-semibold">
                Sample text (short phrase or name — shown on every line)
              </label>
              <input
                id="compare-text"
                type="text"
                value={sampleText}
                onChange={(e) => setSampleText(e.target.value)}
                placeholder="Type a short phrase to compare…"
                autoCorrect="off"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                className="min-h-12 w-full rounded-xl border px-3.5 text-lg"
                style={{
                  backgroundColor: 'var(--surface-subtle)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text)',
                  fontFamily: 'var(--font-model)',
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-1" role="group" aria-label="Page orientation">
                {(['portrait', 'landscape'] as PageOrientation[]).map((ori) => (
                  <button
                    key={ori}
                    type="button"
                    onClick={() => setOrientation(ori)}
                    className="min-h-12 rounded-xl px-3.5 text-sm font-semibold capitalize"
                    style={{
                      backgroundColor: orientation === ori ? 'var(--accent)' : 'var(--surface-subtle)',
                      color: orientation === ori ? 'var(--accent-text)' : 'var(--text)',
                      border: `1px solid ${orientation === ori ? 'var(--accent)' : 'var(--border)'}`,
                    }}
                  >
                    {ori}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="min-h-12 rounded-xl px-3.5 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--surface-subtle)',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                }}
              >
                Reset
              </button>
            </div>
          </section>

          {/* 3 independent line-setting cards */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3" aria-label="Per-line settings">
            {lines.map((line) => {
              const s = line.settings;
              const hasTrace = s.rowModes.includes('trace');
              const hasCopy = s.rowModes.includes('copy');
              return (
                <div
                  key={line.id}
                  className="flex flex-col gap-3 rounded-2xl border p-4 shadow-sm"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    opacity: line.enabled ? 1 : 0.55,
                  }}
                >
                  <div
                    className="flex items-center justify-between pb-2"
                    style={{ borderBottom: '1px solid var(--border)' }}
                  >
                    <h2 className="text-base font-bold">Line {line.id}</h2>
                    <label className="flex min-h-10 cursor-pointer items-center gap-2 text-xs font-semibold">
                      <span>Show</span>
                      <input
                        type="checkbox"
                        checked={line.enabled}
                        onChange={(e) => toggleLine(line.id, e.target.checked)}
                        className="h-5 w-5"
                      />
                    </label>
                  </div>

                  {/* Size */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-semibold">Size (x-height)</span>
                      <span className="font-mono font-semibold" style={{ color: 'var(--accent)' }}>
                        {s.xHeightIn.toFixed(2)}&quot; (tall {(s.xHeightIn * ASCENDER_MULT).toFixed(2)}&quot;)
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {SIZE_PRESETS.map((p) => {
                        const active = Math.abs(s.xHeightIn - p.xHeightIn) < 0.005;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            disabled={!line.enabled}
                            onClick={() => updateLine(line.id, { xHeightIn: p.xHeightIn })}
                            className="min-h-10 rounded-lg px-1.5 text-xs font-semibold"
                            style={{
                              backgroundColor: active ? 'var(--accent)' : 'var(--surface-subtle)',
                              color: active ? 'var(--accent-text)' : 'var(--text)',
                              border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                            }}
                          >
                            {p.shortLabel} {p.xHeightIn.toFixed(2)}&quot;
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="range"
                      aria-label={`Line ${line.id} x-height inches`}
                      disabled={!line.enabled}
                      min={0.25}
                      max={0.7}
                      step={0.01}
                      value={s.xHeightIn}
                      onChange={(e) => updateLine(line.id, { xHeightIn: Number(e.target.value) })}
                      className="w-full"
                    />
                  </div>

                  {/* Mode */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold">Mode</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {MODE_OPTIONS.map((m) => {
                        const active =
                          m.rowModes.length === s.rowModes.length &&
                          m.rowModes.every((rm, i) => rm === s.rowModes[i]);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            disabled={!line.enabled}
                            onClick={() => updateLine(line.id, { rowModes: [...m.rowModes] })}
                            className="min-h-10 rounded-lg px-2 text-xs font-semibold"
                            style={{
                              backgroundColor: active ? 'var(--accent)' : 'var(--surface-subtle)',
                              color: active ? 'var(--accent-text)' : 'var(--text)',
                              border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                            }}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Guide lines */}
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold">Guide lines</span>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <label className="flex min-h-9 items-center gap-1.5">
                        <input
                          type="checkbox"
                          disabled={!line.enabled}
                          checked={s.showBaseline}
                          onChange={(e) => updateLine(line.id, { showBaseline: e.target.checked })}
                          className="h-4 w-4"
                        />
                        <span>Baseline</span>
                      </label>
                      <label className="flex min-h-9 items-center gap-1.5">
                        <input
                          type="checkbox"
                          disabled={!line.enabled}
                          checked={s.showMidLine}
                          onChange={(e) => updateLine(line.id, { showMidLine: e.target.checked })}
                          className="h-4 w-4"
                        />
                        <span>Middle (50%)</span>
                      </label>
                      <label className="flex min-h-9 items-center gap-1.5">
                        <input
                          type="checkbox"
                          disabled={!line.enabled}
                          checked={s.showTopLine}
                          onChange={(e) => updateLine(line.id, { showTopLine: e.target.checked })}
                          className="h-4 w-4"
                        />
                        <span>Top</span>
                      </label>
                    </div>
                  </div>

                  {/* Trace style */}
                  {hasTrace && (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-semibold">Trace style</span>
                      <div className="flex items-center gap-1.5">
                        {(['outline', 'dotted'] as TraceStyle[]).map((style) => (
                          <button
                            key={style}
                            type="button"
                            disabled={!line.enabled}
                            onClick={() => updateLine(line.id, { traceStyle: style })}
                            className="min-h-9 flex-1 rounded-lg px-2 text-xs font-semibold capitalize"
                            style={{
                              backgroundColor: s.traceStyle === style ? 'var(--accent)' : 'var(--surface-subtle)',
                              color: s.traceStyle === style ? 'var(--accent-text)' : 'var(--text)',
                              border: `1px solid ${s.traceStyle === style ? 'var(--accent)' : 'var(--border)'}`,
                            }}
                          >
                            {style}
                          </button>
                        ))}
                        <label className="flex min-h-9 items-center gap-1.5 pl-1 text-xs">
                          <input
                            type="checkbox"
                            disabled={!line.enabled || s.traceStyle !== 'outline'}
                            checked={s.startDotsOn}
                            onChange={(e) => updateLine(line.id, { startDotsOn: e.target.checked })}
                            className="h-4 w-4"
                          />
                          <span>Dots</span>
                        </label>
                      </div>
                    </div>
                  )}

                  {/* Copy model options */}
                  {hasCopy && (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">Model word</span>
                        <span className="font-mono">{Math.round(s.modelFontScale * 100)}%</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(['above', 'below'] as ModelPosition[]).map((pos) => (
                          <button
                            key={pos}
                            type="button"
                            disabled={!line.enabled}
                            onClick={() => updateLine(line.id, { modelPosition: pos })}
                            className="min-h-9 rounded-lg px-2 text-xs font-semibold capitalize"
                            style={{
                              backgroundColor: s.modelPosition === pos ? 'var(--accent)' : 'var(--surface-subtle)',
                              color: s.modelPosition === pos ? 'var(--accent-text)' : 'var(--text)',
                              border: `1px solid ${s.modelPosition === pos ? 'var(--accent)' : 'var(--border)'}`,
                            }}
                          >
                            {pos}
                          </button>
                        ))}
                      </div>
                      <input
                        type="range"
                        aria-label={`Line ${line.id} model size`}
                        disabled={!line.enabled}
                        min={0.75}
                        max={1.35}
                        step={0.05}
                        value={s.modelFontScale}
                        onChange={(e) => updateLine(line.id, { modelFontScale: Number(e.target.value) })}
                        className="w-full"
                      />
                    </div>
                  )}

                  {/* Word gap & border weight */}
                  <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                    <div>
                      <div className="flex justify-between">
                        <span className="font-semibold">Word gap</span>
                        <span className="font-mono">{s.wordGapMult.toFixed(2)}×</span>
                      </div>
                      <input
                        type="range"
                        aria-label={`Line ${line.id} word gap`}
                        disabled={!line.enabled}
                        min={0.5}
                        max={1.6}
                        step={0.05}
                        value={s.wordGapMult}
                        onChange={(e) => updateLine(line.id, { wordGapMult: Number(e.target.value) })}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between">
                        <span className="font-semibold">Border</span>
                        <span className="font-mono">{s.borderWeightPt.toFixed(2)} pt</span>
                      </div>
                      <input
                        type="range"
                        aria-label={`Line ${line.id} border weight`}
                        disabled={!line.enabled}
                        min={1.0}
                        max={4.0}
                        step={0.25}
                        value={s.borderWeightPt}
                        onChange={(e) => updateLine(line.id, { borderWeightPt: Number(e.target.value) })}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </section>

          {layout.overflowsPage && (
            <div
              role="alert"
              className="rounded-xl border px-4 py-3 text-sm"
              style={{
                backgroundColor: 'var(--warning-bg)',
                borderColor: 'var(--warning-border)',
                color: 'var(--warning-text)',
              }}
            >
              <strong>Heads up:</strong> These 3 lines are taller than one page (box sizes are never
              auto-shrunk). Try a shorter phrase, single-row modes (Trace or Copy), slightly smaller
              sizes, or uncheck one line so everything fits cleanly on one sheet.
            </div>
          )}

          {/* Live single-page preview */}
          <section className="flex flex-col items-center gap-2" aria-label="Comparison preview">
            <div
              className="text-xs font-semibold uppercase tracking-wide"
              style={{ color: 'var(--text-muted)' }}
            >
              Comparison Sheet Preview · US Letter ({layout.pageWidthIn} × {layout.pageHeightIn} in)
            </div>
            <div
              className="w-full max-w-3xl overflow-hidden rounded-lg border"
              style={{ borderColor: 'var(--border)', boxShadow: 'var(--paper-shadow)' }}
            >
              <CompareCalibrationSvg layout={layout} className="preview-svg" />
            </div>
          </section>

          <footer className="pt-2 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            Build {__BUILD_INFO__}
          </footer>
        </main>
      </div>

      <div className="print-only" aria-hidden="true">
        <div className="print-page">
          <CompareCalibrationSvg
            layout={layout}
            className="print-svg"
            cropIn={
              isIpad
                ? sheetPrintCrop({ widthIn: layout.pageWidthIn, heightIn: layout.pageHeightIn })
                : undefined
            }
          />
        </div>
      </div>
    </>
  );
}
