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
import { AlertIcon, AppMark, ArrowLeftIcon, PrinterIcon, UndoIcon } from './Icons.tsx';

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
        <header className="ui-header sticky top-0 z-30">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 py-3 safe-x">
            <div className="flex items-center gap-3">
              <AppMark size={34} className="shrink-0" />
              <div>
                <h1 className="text-lg font-bold tracking-tight sm:text-xl">
                  Line Comparison Calibration
                </h1>
                <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                  Compare up to 3 settings on one printed sheet at exact physical size.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="/"
                className="ui-btn ui-btn-secondary flex min-h-12 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold"
              >
                <ArrowLeftIcon size={16} />
                <span>Back to App</span>
              </a>
              <button
                type="button"
                onClick={handlePrint}
                className="ui-btn ui-btn-primary flex min-h-12 items-center gap-2 rounded-xl px-5 text-base font-bold"
              >
                <PrinterIcon size={18} />
                <span>Print Comparison</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto flex max-w-6xl flex-col gap-5 py-5 safe-x">
          {/* Shared sample text & page options */}
          <section className="ui-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
            <div className="flex-1">
              <label htmlFor="compare-text" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-subtle)' }}>
                Sample text (shown on every line)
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
                className="ui-input min-h-12 w-full rounded-xl px-3.5 text-lg"
                style={{ fontFamily: 'var(--font-model)' }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="ui-tray inline-flex gap-1 rounded-xl p-1" role="group" aria-label="Page orientation">
                {(['portrait', 'landscape'] as PageOrientation[]).map((ori) => {
                  const active = orientation === ori;
                  return (
                    <button
                      key={ori}
                      type="button"
                      data-active={active}
                      onClick={() => setOrientation(ori)}
                      className="ui-btn ui-seg-item ui-seg-item-accent min-h-10 rounded-lg px-3.5 text-sm font-semibold capitalize"
                    >
                      {ori}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="ui-btn ui-btn-secondary flex min-h-12 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold"
              >
                <UndoIcon size={15} />
                <span>Reset</span>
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
                  className="ui-card flex flex-col gap-3.5 rounded-2xl p-4 transition-opacity"
                  style={{ opacity: line.enabled ? 1 : 0.55 }}
                >
                  <div
                    className="flex items-center justify-between pb-2.5"
                    style={{ borderBottom: '1px solid var(--border)' }}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="tabular-nums flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold"
                        style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-text)' }}
                      >
                        {line.id}
                      </span>
                      <h2 className="text-base font-bold">Line {line.id}</h2>
                    </div>
                    <label className="flex min-h-10 cursor-pointer items-center gap-2 text-xs font-semibold">
                      <span style={{ color: 'var(--text-muted)' }}>Show</span>
                      <span className="ui-switch-track" data-checked={line.enabled}>
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={line.enabled}
                          onChange={(e) => toggleLine(line.id, e.target.checked)}
                        />
                        <span className="ui-switch-thumb" aria-hidden="true" />
                      </span>
                    </label>
                  </div>

                  {/* Size */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-semibold">Size (x-height)</span>
                      <span
                        className="tabular-nums rounded-md px-1.5 py-0.5 font-mono font-semibold"
                        style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-text)' }}
                      >
                        {s.xHeightIn.toFixed(2)}&quot; (tall {(s.xHeightIn * ASCENDER_MULT).toFixed(2)}&quot;)
                      </span>
                    </div>
                    <div className="ui-tray grid grid-cols-4 gap-1 rounded-xl p-1">
                      {SIZE_PRESETS.map((p) => {
                        const active = Math.abs(s.xHeightIn - p.xHeightIn) < 0.005;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            data-active={active}
                            disabled={!line.enabled}
                            onClick={() => updateLine(line.id, { xHeightIn: p.xHeightIn })}
                            className="ui-btn ui-seg-item ui-seg-item-accent tabular-nums min-h-9 rounded-lg px-1 text-xs font-semibold"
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
                      className="ui-range w-full"
                    />
                  </div>

                  {/* Mode */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold">Mode</span>
                    <div className="ui-tray grid grid-cols-2 gap-1 rounded-xl p-1">
                      {MODE_OPTIONS.map((m) => {
                        const active =
                          m.rowModes.length === s.rowModes.length &&
                          m.rowModes.every((rm, i) => rm === s.rowModes[i]);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            data-active={active}
                            disabled={!line.enabled}
                            onClick={() => updateLine(line.id, { rowModes: [...m.rowModes] })}
                            className="ui-btn ui-seg-item ui-seg-item-accent min-h-9 rounded-lg px-2 text-xs font-semibold"
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Guide lines */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold">Guide lines</span>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <label className="flex min-h-9 cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          disabled={!line.enabled}
                          checked={s.showBaseline}
                          onChange={(e) => updateLine(line.id, { showBaseline: e.target.checked })}
                          className="h-4 w-4 accent-[var(--accent)]"
                        />
                        <span>Baseline</span>
                      </label>
                      <label className="flex min-h-9 cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          disabled={!line.enabled}
                          checked={s.showMidLine}
                          onChange={(e) => updateLine(line.id, { showMidLine: e.target.checked })}
                          className="h-4 w-4 accent-[var(--accent)]"
                        />
                        <span>Middle (50%)</span>
                      </label>
                      <label className="flex min-h-9 cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          disabled={!line.enabled}
                          checked={s.showTopLine}
                          onChange={(e) => updateLine(line.id, { showTopLine: e.target.checked })}
                          className="h-4 w-4 accent-[var(--accent)]"
                        />
                        <span>Top</span>
                      </label>
                    </div>
                  </div>

                  {/* Trace style */}
                  {hasTrace && (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-semibold">Trace style</span>
                      <div className="flex items-center gap-2">
                        <div className="ui-tray flex flex-1 gap-1 rounded-xl p-1">
                          {(['outline', 'dotted'] as TraceStyle[]).map((style) => {
                            const active = s.traceStyle === style;
                            return (
                              <button
                                key={style}
                                type="button"
                                data-active={active}
                                disabled={!line.enabled}
                                onClick={() => updateLine(line.id, { traceStyle: style })}
                                className="ui-btn ui-seg-item ui-seg-item-accent min-h-8 flex-1 rounded-lg px-2 text-xs font-semibold capitalize"
                              >
                                {style}
                              </button>
                            );
                          })}
                        </div>
                        <label className="flex min-h-9 cursor-pointer items-center gap-1.5 text-xs">
                          <input
                            type="checkbox"
                            disabled={!line.enabled || s.traceStyle !== 'outline'}
                            checked={s.startDotsOn}
                            onChange={(e) => updateLine(line.id, { startDotsOn: e.target.checked })}
                            className="h-4 w-4 accent-[var(--accent)]"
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
                        <span className="tabular-nums font-mono" style={{ color: 'var(--text-muted)' }}>
                          {Math.round(s.modelFontScale * 100)}%
                        </span>
                      </div>
                      <div className="ui-tray grid grid-cols-2 gap-1 rounded-xl p-1">
                        {(['above', 'below'] as ModelPosition[]).map((pos) => {
                          const active = s.modelPosition === pos;
                          return (
                            <button
                              key={pos}
                              type="button"
                              data-active={active}
                              disabled={!line.enabled}
                              onClick={() => updateLine(line.id, { modelPosition: pos })}
                              className="ui-btn ui-seg-item ui-seg-item-accent min-h-8 rounded-lg px-2 text-xs font-semibold capitalize"
                            >
                              {pos}
                            </button>
                          );
                        })}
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
                        className="ui-range w-full"
                      />
                    </div>
                  )}

                  {/* Word gap & border weight */}
                  <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                    <div>
                      <div className="flex justify-between">
                        <span className="font-semibold">Word gap</span>
                        <span className="tabular-nums font-mono" style={{ color: 'var(--text-muted)' }}>
                          {s.wordGapMult.toFixed(2)}×
                        </span>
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
                        className="ui-range w-full"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between">
                        <span className="font-semibold">Border</span>
                        <span className="tabular-nums font-mono" style={{ color: 'var(--text-muted)' }}>
                          {s.borderWeightPt.toFixed(2)} pt
                        </span>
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
                        className="ui-range w-full"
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
              className="flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm"
              style={{
                backgroundColor: 'var(--warning-bg)',
                borderColor: 'var(--warning-border)',
                color: 'var(--warning-text)',
              }}
            >
              <AlertIcon size={18} className="mt-0.5 shrink-0" />
              <span>
                <strong>Heads up:</strong> These 3 lines are taller than one page (box sizes are
                never auto-shrunk). Try a shorter phrase, single-row modes (Trace or Copy), slightly
                smaller sizes, or turn off one line so everything fits cleanly on one sheet.
              </span>
            </div>
          )}

          {/* Live single-page preview */}
          <section className="flex flex-col items-center gap-2.5" aria-label="Comparison preview">
            <div
              className="tabular-nums rounded-full px-3 py-1 text-xs font-semibold tracking-wide"
              style={{
                backgroundColor: 'var(--surface)',
                color: 'var(--text-muted)',
                border: '1px solid var(--border)',
              }}
            >
              Comparison Sheet Preview · US Letter ({layout.pageWidthIn} × {layout.pageHeightIn} in)
            </div>
            <div
              className="w-full max-w-3xl overflow-hidden rounded-md"
              style={{ boxShadow: 'var(--paper-shadow)' }}
            >
              <CompareCalibrationSvg layout={layout} className="preview-svg" />
            </div>
          </section>

          <footer className="pt-2 text-center text-xs" style={{ color: 'var(--text-subtle)' }}>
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
