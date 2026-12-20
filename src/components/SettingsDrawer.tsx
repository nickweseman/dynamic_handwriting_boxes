import { IOS_PRINT_MARGIN_Y_IN } from '../lib/printArea.ts';
import {
  ASCENDER_MULT,
  DEFAULT_SETTINGS,
  REPEAT_PRESETS,
  SIZE_PRESETS,
  type CaseTransform,
  type ModelPosition,
  type TraceStyle,
  type PageOrientation,
  type RowMode,
  type SheetSettings,
} from '../engine/index.ts';

export interface SettingsDrawerProps {
  open: boolean;
  settings: SheetSettings;
  onChange: (next: SheetSettings) => void;
  onClose: () => void;
  /** iPad only: layout margin floor for true-size AirPrint (see src/lib/printArea.ts). */
  minMarginIn?: number;
}

const MODE_LABELS: Record<RowMode, string> = {
  trace: 'Trace',
  copy: 'Copy',
  boxes: 'Boxes only',
};

export function SettingsDrawer({
  open,
  settings,
  onChange,
  onClose,
  minMarginIn,
}: SettingsDrawerProps) {
  if (!open) return null;

  const update = (patch: Partial<SheetSettings>) => {
    onChange({ ...settings, ...patch });
  };

  const setRowCount = (count: number) => {
    const clamped = Math.min(3, Math.max(1, count));
    const next = [...settings.rowModes];
    while (next.length < clamped) {
      next.push(next.length === 1 ? 'copy' : 'boxes');
    }
    update({ rowModes: next.slice(0, clamped) });
  };

  const setRowModeAt = (idx: number, mode: RowMode) => {
    const next = [...settings.rowModes];
    next[idx] = mode;
    update({ rowModes: next });
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end"
      style={{ backgroundColor: 'var(--overlay)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Parent settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="flex h-full w-full max-w-md flex-col overflow-y-auto overscroll-contain p-5 shadow-2xl safe-top safe-bottom"
        style={{
          backgroundColor: 'var(--surface)',
          color: 'var(--text)',
          borderLeft: '1px solid var(--border)',
        }}
      >
        <div
          className="mb-4 flex items-center justify-between pb-3"
          style={{ borderBottom: '1px solid var(--border)' }}
        >
          <div>
            <h2 className="text-lg font-bold">Parent Settings</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              All dimensions are physical inches on US Letter paper.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-12 min-w-12 rounded-lg px-3 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--surface-subtle)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
            }}
          >
            Done
          </button>
        </div>

        <div className="flex flex-col gap-5 text-sm">
          {/* Box size */}
          <section className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between">
              <label htmlFor="slider-xheight" className="font-semibold">
                Box size (x-height)
              </label>
              <span className="font-mono text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                {settings.xHeightIn.toFixed(2)} in (tall {(settings.xHeightIn * ASCENDER_MULT).toFixed(2)} in)
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {SIZE_PRESETS.map((p) => {
                const active = Math.abs(settings.xHeightIn - p.xHeightIn) < 0.005;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => update({ xHeightIn: p.xHeightIn })}
                    className="min-h-11 rounded-lg px-2 py-1 text-center text-xs font-semibold"
                    style={{
                      backgroundColor: active ? 'var(--accent)' : 'var(--surface-subtle)',
                      color: active ? 'var(--accent-text)' : 'var(--text)',
                      border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                    }}
                  >
                    <div>{p.shortLabel}</div>
                    <div className="font-normal opacity-90">{p.xHeightIn.toFixed(2)}&quot;</div>
                  </button>
                );
              })}
            </div>
            <input
              id="slider-xheight"
              type="range"
              min={0.25}
              max={0.7}
              step={0.01}
              value={settings.xHeightIn}
              onChange={(e) => update({ xHeightIn: Number(e.target.value) })}
              className="w-full"
            />
          </section>

          {/* Repeat rows */}
          <section className="flex flex-col gap-2">
            <span className="font-semibold">Repeat rows per line</span>
            <div className="flex flex-wrap gap-1.5">
              {REPEAT_PRESETS.map((preset) => {
                const active =
                  preset.rowModes.length === settings.rowModes.length &&
                  preset.rowModes.every((m, i) => m === settings.rowModes[i]);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => update({ rowModes: [...preset.rowModes] })}
                    className="min-h-10 rounded-lg px-2.5 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: active ? 'var(--accent)' : 'var(--surface-subtle)',
                      color: active ? 'var(--accent-text)' : 'var(--text)',
                      border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                    }}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Rows:
              </span>
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRowCount(n)}
                  className="min-h-9 min-w-9 rounded-md px-2 text-xs font-semibold"
                  style={{
                    backgroundColor:
                      settings.rowModes.length === n ? 'var(--accent-soft)' : 'var(--surface-subtle)',
                    color:
                      settings.rowModes.length === n ? 'var(--accent-soft-text)' : 'var(--text)',
                    border: '1px solid var(--border)',
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-1.5">
              {settings.rowModes.map((mode, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Row {idx + 1}
                  </span>
                  <div className="flex gap-1">
                    {(['trace', 'copy', 'boxes'] as RowMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setRowModeAt(idx, m)}
                        className="min-h-9 rounded-md px-2.5 text-xs font-semibold"
                        style={{
                          backgroundColor: mode === m ? 'var(--accent)' : 'var(--surface-subtle)',
                          color: mode === m ? 'var(--accent-text)' : 'var(--text)',
                          border: `1px solid ${mode === m ? 'var(--accent)' : 'var(--border)'}`,
                        }}
                      >
                        {MODE_LABELS[m]}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Page orientation & margins */}
          <section className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="font-semibold">Orientation</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['portrait', 'landscape'] as PageOrientation[]).map((ori) => (
                  <button
                    key={ori}
                    type="button"
                    onClick={() => update({ orientation: ori })}
                    className="min-h-10 rounded-lg px-2 text-xs font-semibold capitalize"
                    style={{
                      backgroundColor:
                        settings.orientation === ori ? 'var(--accent)' : 'var(--surface-subtle)',
                      color: settings.orientation === ori ? 'var(--accent-text)' : 'var(--text)',
                      border: `1px solid ${settings.orientation === ori ? 'var(--accent)' : 'var(--border)'}`,
                    }}
                  >
                    {ori}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between">
                <label htmlFor="slider-margin" className="font-semibold">
                  Margins
                </label>
                <span className="font-mono text-xs">{settings.marginIn.toFixed(2)} in</span>
              </div>
              <input
                id="slider-margin"
                type="range"
                min={0.4}
                max={0.75}
                step={0.05}
                value={settings.marginIn}
                onChange={(e) => update({ marginIn: Number(e.target.value) })}
                className="mt-2 w-full"
              />
              {minMarginIn !== undefined && (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  On iPad, sheets use wider margins (at least {minMarginIn.toFixed(2)} in sides,{' '}
                  {IOS_PRINT_MARGIN_Y_IN.toFixed(2)} in top and bottom) so AirPrint prints boxes at true size.
                </p>
              )}
            </div>
          </section>

          {/* Fine spacing & stroke controls */}
          <section className="flex flex-col gap-3">
            <div>
              <div className="flex justify-between">
                <label htmlFor="slider-border" className="font-semibold">
                  Border weight
                </label>
                <span className="font-mono text-xs">{settings.borderWeightPt.toFixed(2)} pt</span>
              </div>
              <input
                id="slider-border"
                type="range"
                min={1.0}
                max={4.0}
                step={0.25}
                value={settings.borderWeightPt}
                onChange={(e) => update({ borderWeightPt: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between">
                <label htmlFor="slider-wordgap" className="font-semibold">
                  Word gap
                </label>
                <span className="font-mono text-xs">{settings.wordGapMult.toFixed(2)} × H</span>
              </div>
              <input
                id="slider-wordgap"
                type="range"
                min={0.5}
                max={1.6}
                step={0.05}
                value={settings.wordGapMult}
                onChange={(e) => update({ wordGapMult: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between">
                <label htmlFor="slider-linegap" className="font-semibold">
                  Line gap
                </label>
                <span className="font-mono text-xs">{settings.lineGapMult.toFixed(2)} × H</span>
              </div>
              <input
                id="slider-linegap"
                type="range"
                min={0.3}
                max={1.2}
                step={0.05}
                value={settings.lineGapMult}
                onChange={(e) => update({ lineGapMult: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div>
              <div className="flex justify-between">
                <label htmlFor="slider-modelfont" className="font-semibold">
                  Model word size (Copy mode)
                </label>
                <span className="font-mono text-xs">{Math.round(settings.modelFontScale * 100)}%</span>
              </div>
              <input
                id="slider-modelfont"
                type="range"
                min={0.75}
                max={1.35}
                step={0.05}
                value={settings.modelFontScale}
                onChange={(e) => update({ modelFontScale: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="font-semibold">Model words (Copy mode)</span>
              <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Model word position">
                {(
                  [
                    { id: 'above', label: 'Above the boxes' },
                    { id: 'below', label: 'Below the boxes' },
                  ] as Array<{ id: ModelPosition; label: string }>
                ).map((p) => {
                  const active = settings.modelPosition === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => update({ modelPosition: p.id })}
                      className="min-h-11 rounded-lg px-2 text-xs font-semibold"
                      style={{
                        backgroundColor: active ? 'var(--accent)' : 'var(--surface-subtle)',
                        color: active ? 'var(--accent-text)' : 'var(--text)',
                        border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                      }}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="font-semibold">Trace letters (Trace mode)</span>
              <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Trace letter style">
                {(
                  [
                    { id: 'outline', label: 'Outline letters' },
                    { id: 'dotted', label: 'Dotted letters' },
                  ] as Array<{ id: TraceStyle; label: string }>
                ).map((t) => {
                  const active = settings.traceStyle === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => update({ traceStyle: t.id })}
                      className="min-h-11 rounded-lg px-2 text-xs font-semibold"
                      style={{
                        backgroundColor: active ? 'var(--accent)' : 'var(--surface-subtle)',
                        color: active ? 'var(--accent-text)' : 'var(--text)',
                        border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                      }}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
              <label className="flex min-h-10 items-center justify-between gap-3">
                <span>Start dots (where each stroke begins)</span>
                <input
                  type="checkbox"
                  checked={settings.startDotsOn}
                  disabled={settings.traceStyle !== 'outline'}
                  onChange={(e) => update({ startDotsOn: e.target.checked })}
                  className="h-5 w-5"
                />
              </label>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Start dots work with outline letters. Check them first on the{' '}
                <a href="/?startdots" className="underline" style={{ color: 'var(--accent)' }}>
                  start-dot chart
                </a>
                , or print 3 different sizes/styles side by side on the{' '}
                <a href="/?compare" className="underline" style={{ color: 'var(--accent)' }}>
                  line comparison page
                </a>
                .
              </p>
            </div>
          </section>

          {/* Visual cues & header */}
          <section className="flex flex-col gap-2.5">
            <span className="font-semibold">Sheet guides &amp; header</span>
            <label className="flex min-h-10 items-center justify-between gap-3">
              <span>Dashed baseline (bottom line)</span>
              <input
                type="checkbox"
                checked={settings.showBaseline}
                onChange={(e) => update({ showBaseline: e.target.checked })}
                className="h-5 w-5"
              />
            </label>
            <label className="flex min-h-10 items-center justify-between gap-3">
              <span>Dashed middle line (x-height)</span>
              <input
                type="checkbox"
                checked={settings.showMidLine}
                onChange={(e) => update({ showMidLine: e.target.checked })}
                className="h-5 w-5"
              />
            </label>
            <label className="flex min-h-10 items-center justify-between gap-3">
              <span>Dashed top line (tall letters)</span>
              <input
                type="checkbox"
                checked={settings.showTopLine}
                onChange={(e) => update({ showTopLine: e.target.checked })}
                className="h-5 w-5"
              />
            </label>
            <label className="flex min-h-10 items-center justify-between gap-3">
              <span>Name / Date header on page 1</span>
              <input
                type="checkbox"
                checked={settings.showHeader}
                onChange={(e) => update({ showHeader: e.target.checked })}
                className="h-5 w-5"
              />
            </label>
            <div className="flex flex-col gap-1">
              <label htmlFor="input-sheet-title" className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Optional sheet title (printed at top of page 1)
              </label>
              <input
                id="input-sheet-title"
                type="text"
                value={settings.headerTitle}
                onChange={(e) => update({ headerTitle: e.target.value })}
                placeholder="Leave blank for clean sheet"
                className="min-h-11 rounded-lg px-3 text-base"
                style={{
                  backgroundColor: 'var(--surface-subtle)',
                  border: '1px solid var(--border)',
                  color: 'var(--text)',
                }}
              />
            </div>
          </section>

          {/* Case handling */}
          <section className="flex flex-col gap-2">
            <span className="font-semibold">Case on printed sheet</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'as-typed', label: 'As typed' },
                  { id: 'lowercase', label: 'lowercase' },
                  { id: 'sentence-case', label: 'Sentence' },
                ] as Array<{ id: CaseTransform; label: string }>
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => update({ caseTransform: c.id })}
                  className="min-h-10 rounded-lg px-2 text-xs font-semibold"
                  style={{
                    backgroundColor:
                      settings.caseTransform === c.id ? 'var(--accent)' : 'var(--surface-subtle)',
                    color: settings.caseTransform === c.id ? 'var(--accent-text)' : 'var(--text)',
                    border: `1px solid ${settings.caseTransform === c.id ? 'var(--accent)' : 'var(--border)'}`,
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Applies to the sheet only — your original text is never modified.
            </p>
          </section>

          {/* Privacy & dictation note */}
          <section
            className="rounded-lg p-3 text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--surface-subtle)',
              border: '1px solid var(--border)',
              color: 'var(--text-muted)',
            }}
          >
            <strong style={{ color: 'var(--text)' }}>Privacy &amp; dictation:</strong> Settings and
            text stay in this browser only (no server, account, or tracking). When browser speech
            recognition is used, audio is processed by the browser vendor
            (Microsoft/Google/Apple), not by this app; this app stores no audio and sends nothing
            anywhere else. Typing always works. OS dictation into the text box is also fully
            supported: on Windows, <strong>Win + H</strong> voice typing; on iPad, tap the text box
            and use the <strong>microphone key</strong> on the keyboard (Apple processes that
            audio). On iPad, the Safari tab and the Home Screen app keep separate saved text and
            settings.
          </section>

          {/* Reset */}
          <button
            type="button"
            onClick={() =>
              onChange({ ...DEFAULT_SETTINGS, rowModes: [...DEFAULT_SETTINGS.rowModes] })
            }
            className="min-h-11 rounded-lg px-4 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--danger-bg)',
              color: 'var(--danger)',
              border: '1px solid var(--border)',
            }}
          >
            Reset all settings to defaults
          </button>
        </div>
      </div>
    </div>
  );
}
