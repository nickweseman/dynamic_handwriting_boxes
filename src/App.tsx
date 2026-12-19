import { useEffect, useMemo, useState } from 'react';
import {
  layoutDocument,
  SIZE_PRESETS,
  type RowMode,
  type Sheet,
  type SheetSettings,
} from './engine/index.ts';
import { CalibrationSvg } from './components/CalibrationSvg.tsx';
import { SettingsDrawer } from './components/SettingsDrawer.tsx';
import { SheetSvg } from './components/SheetSvg.tsx';
import { loadSheet, saveSheet } from './lib/storage.ts';

const QUICK_MODES: ReadonlyArray<{ id: string; label: string; rowModes: RowMode[] }> = [
  { id: 'trace-copy', label: 'Trace → Copy', rowModes: ['trace', 'copy'] },
  { id: 'trace', label: 'Trace', rowModes: ['trace'] },
  { id: 'copy', label: 'Copy', rowModes: ['copy'] },
  { id: 'boxes', label: 'Boxes only', rowModes: ['boxes'] },
];

type PrintTarget = 'sheet' | 'calibration';

export function App() {
  const [sheet, setSheet] = useState<Sheet>(() => loadSheet());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [peekActive, setPeekActive] = useState(false);
  const [undoText, setUndoText] = useState<string | null>(null);
  const [printTarget, setPrintTarget] = useState<PrintTarget>('sheet');
  const [showCalibrationPreview, setShowCalibrationPreview] = useState(false);

  useEffect(() => {
    saveSheet(sheet);
  }, [sheet]);

  useEffect(() => {
    const handleAfterPrint = () => {
      setPrintTarget('sheet');
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  const layout = useMemo(
    () => layoutDocument(sheet.text, sheet.settings),
    [sheet.text, sheet.settings],
  );

  const hasBoxesOnlyRow = sheet.settings.rowModes.includes('boxes');

  const updateText = (nextText: string) => {
    setUndoText(null);
    setSheet((prev) => ({ ...prev, text: nextText }));
  };

  const updateSettings = (nextSettings: SheetSettings) => {
    setSheet((prev) => ({ ...prev, settings: nextSettings }));
  };

  const handleClear = () => {
    if (!sheet.text.trim()) return;
    if (sheet.text.length >= 40) {
      const ok = window.confirm('Clear all text from the sheet?');
      if (!ok) return;
    }
    setUndoText(sheet.text);
    setSheet((prev) => ({ ...prev, text: '' }));
  };

  const handleUndoClear = () => {
    if (undoText === null) return;
    setSheet((prev) => ({ ...prev, text: undoText }));
    setUndoText(null);
  };

  const triggerPrint = (target: PrintTarget) => {
    setPrintTarget(target);
    // Let React flush the print target & @page size before opening the OS print dialog
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  };

  const activePageSizeCss =
    printTarget === 'calibration'
      ? '8.5in 11in'
      : sheet.settings.orientation === 'landscape'
        ? '11in 8.5in'
        : '8.5in 11in';

  return (
    <>
      <style>{`@media print { @page { size: ${activePageSizeCss}; margin: 0; } }`}</style>

      {/* Screen UI */}
      <div className="no-print min-h-screen pb-24 safe-top safe-bottom">
        {/* Header */}
        <header
          className="sticky top-0 z-30 border-b"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--border)',
          }}
        >
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 py-3 safe-x">
            <div>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Handwriting Boxes</h1>
              <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                x-height {sheet.settings.xHeightIn.toFixed(2)} in ·{' '}
                {sheet.settings.rowModes.map((m) => m[0].toUpperCase() + m.slice(1)).join(' → ')}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="min-h-12 min-w-12 rounded-xl px-4 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--surface-subtle)',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                }}
              >
                Settings
              </button>
              <button
                type="button"
                onClick={() => triggerPrint('sheet')}
                className="min-h-12 min-w-12 rounded-xl px-5 text-base font-bold shadow-sm"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-text)',
                }}
              >
                Print
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto flex max-w-5xl flex-col gap-5 py-5 safe-x">
          {/* Text input card */}
          <section
            className="rounded-2xl border p-4 shadow-sm sm:p-5"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
            }}
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="sheet-text" className="text-base font-bold">
                Sentence or paragraph
              </label>
              <div className="flex items-center gap-2">
                {undoText !== null && (
                  <button
                    type="button"
                    onClick={handleUndoClear}
                    className="min-h-12 rounded-xl px-3.5 text-sm font-semibold"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-soft-text)',
                    }}
                  >
                    Undo Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={!sheet.text}
                  className="min-h-12 rounded-xl px-3.5 text-sm font-semibold disabled:opacity-40"
                  style={{
                    backgroundColor: 'var(--surface-subtle)',
                    border: '1px solid var(--border)',
                    color: 'var(--text)',
                  }}
                >
                  Clear
                </button>
              </div>
            </div>

            <textarea
              id="sheet-text"
              rows={3}
              value={sheet.text}
              onChange={(e) => updateText(e.target.value)}
              placeholder="Type or paste a sentence here…"
              autoCorrect="off"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="w-full resize-y rounded-xl border p-3.5 text-xl leading-relaxed focus:outline-none focus:ring-2"
              style={{
                backgroundColor: 'var(--surface-subtle)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text)',
                fontFamily: 'var(--font-model)',
              }}
            />

            {/* Kid-facing quick controls: Mode + Physical Size */}
            <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Practice mode">
                {QUICK_MODES.map((m) => {
                  const active =
                    m.rowModes.length === sheet.settings.rowModes.length &&
                    m.rowModes.every((rm, i) => rm === sheet.settings.rowModes[i]);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updateSettings({ ...sheet.settings, rowModes: [...m.rowModes] })}
                      className="min-h-12 min-w-12 rounded-xl px-4 text-sm font-bold"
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

              <div className="flex flex-wrap gap-2" role="group" aria-label="Box size presets">
                {SIZE_PRESETS.map((p) => {
                  const active = Math.abs(sheet.settings.xHeightIn - p.xHeightIn) < 0.005;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => updateSettings({ ...sheet.settings, xHeightIn: p.xHeightIn })}
                      className="min-h-12 min-w-12 rounded-xl px-3 text-sm font-semibold"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--surface-subtle)',
                        color: active ? 'var(--accent-soft-text)' : 'var(--text)',
                        border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                      }}
                    >
                      {p.shortLabel} {p.xHeightIn.toFixed(2)}&quot;
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Stats + Calibration + Peek */}
            <div
              className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 text-sm"
              style={{ borderTop: '1px solid var(--border)', color: 'var(--text-muted)' }}
            >
              <div>
                <strong>{layout.sentenceCount}</strong>{' '}
                {layout.sentenceCount === 1 ? 'sentence' : 'sentences'} ·{' '}
                <strong>{layout.wordCount}</strong> {layout.wordCount === 1 ? 'word' : 'words'} ·{' '}
                <strong>{layout.pages.length}</strong>{' '}
                {layout.pages.length === 1 ? 'page' : 'pages'} ({sheet.settings.orientation})
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {hasBoxesOnlyRow && (
                  <button
                    type="button"
                    onPointerDown={() => setPeekActive(true)}
                    onPointerUp={() => setPeekActive(false)}
                    onPointerLeave={() => setPeekActive(false)}
                    onPointerCancel={() => setPeekActive(false)}
                    onKeyDown={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') setPeekActive(true);
                    }}
                    onKeyUp={() => setPeekActive(false)}
                    className="min-h-12 rounded-xl px-4 text-sm font-semibold select-none"
                    style={{
                      backgroundColor: peekActive ? 'var(--accent)' : 'var(--accent-soft)',
                      color: peekActive ? 'var(--accent-text)' : 'var(--accent-soft-text)',
                    }}
                  >
                    Hold to Peek
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowCalibrationPreview((v) => !v)}
                  className="min-h-12 rounded-xl px-3.5 text-sm font-semibold"
                  style={{
                    backgroundColor: showCalibrationPreview
                      ? 'var(--accent-soft)'
                      : 'var(--surface-subtle)',
                    color: showCalibrationPreview ? 'var(--accent-soft-text)' : 'var(--text)',
                    border: '1px solid var(--border)',
                  }}
                >
                  {showCalibrationPreview ? 'Back to Sheet' : 'Calibration Page'}
                </button>

                <button
                  type="button"
                  onClick={() => triggerPrint('calibration')}
                  className="min-h-12 rounded-xl px-3.5 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--surface-subtle)',
                    color: 'var(--text)',
                    border: '1px solid var(--border)',
                  }}
                >
                  Print Calibration
                </button>
              </div>
            </div>
          </section>

          {/* Warnings banner (e.g. long word split across lines) */}
          {layout.warnings.length > 0 && (
            <div
              role="alert"
              className="rounded-xl border px-4 py-3 text-sm"
              style={{
                backgroundColor: 'var(--warning-bg)',
                borderColor: 'var(--warning-border)',
                color: 'var(--warning-text)',
              }}
            >
              {layout.warnings.map((w, idx) => (
                <div key={idx}>
                  <strong>Note:</strong> {w.message} Box size was kept at{' '}
                  {sheet.settings.xHeightIn.toFixed(2)} in (never auto-shrunk).
                </div>
              ))}
            </div>
          )}

          {/* Live Paginated Preview (or Calibration Preview) */}
          <section className="flex flex-col gap-6" aria-label="Sheet preview">
            {showCalibrationPreview ? (
              <div className="flex flex-col items-center gap-2">
                <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
                  Calibration Page Preview (US Letter · 100% Scale Check)
                </div>
                <div
                  className="w-full max-w-3xl overflow-hidden rounded-lg border"
                  style={{
                    borderColor: 'var(--border)',
                    boxShadow: 'var(--paper-shadow)',
                  }}
                >
                  <CalibrationSvg settings={sheet.settings} className="preview-svg" />
                </div>
              </div>
            ) : (
              layout.pages.map((page) => (
                <div key={page.pageIndex} className="flex flex-col items-center gap-2">
                  <div
                    className="text-xs font-semibold uppercase tracking-wide"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Page {page.pageIndex + 1} of {layout.pages.length} · US Letter ({page.widthIn} ×{' '}
                    {page.heightIn} in)
                  </div>
                  <div
                    className="w-full max-w-3xl overflow-hidden rounded-lg border"
                    style={{
                      borderColor: 'var(--border)',
                      boxShadow: 'var(--paper-shadow)',
                    }}
                  >
                    {layout.wordCount === 0 ? (
                      <div
                        className="flex aspect-[8.5/11] items-center justify-center p-8 text-center text-lg"
                        style={{ backgroundColor: '#ffffff', color: 'var(--text-muted)' }}
                      >
                        Type or paste a sentence above to generate your letter boxes.
                      </div>
                    ) : (
                      <SheetSvg
                        page={page}
                        settings={sheet.settings}
                        peekActive={peekActive}
                        className="preview-svg"
                      />
                    )}
                  </div>
                </div>
              ))
            )}
          </section>

          <footer
            className="pt-2 text-center text-xs"
            style={{ color: 'var(--text-muted)' }}
          >
            Build {__BUILD_INFO__}
          </footer>
        </main>

        <SettingsDrawer
          open={settingsOpen}
          settings={sheet.settings}
          onChange={updateSettings}
          onClose={() => setSettingsOpen(false)}
        />
      </div>

      {/* Exact inch-unit Print Output (hidden on screen, sole content when printing) */}
      <div className="print-only" aria-hidden="true">
        {printTarget === 'calibration' ? (
          <div className="print-page">
            <CalibrationSvg settings={sheet.settings} className="print-svg" />
          </div>
        ) : (
          layout.pages.map((page) => (
            <div key={page.pageIndex} className="print-page">
              <SheetSvg page={page} settings={sheet.settings} className="print-svg" />
            </div>
          ))
        )}
      </div>
    </>
  );
}
