import { useEffect } from 'react';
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
import {
  CloseIcon,
  ColumnsIcon,
  DotsGridIcon,
  InfoIcon,
  PrinterIcon,
  RulerIcon,
} from './Icons.tsx';

export interface SettingsDrawerProps {
  open: boolean;
  settings: SheetSettings;
  onChange: (next: SheetSettings) => void;
  onClose: () => void;
  /** iPad only: layout margin floor for true-size AirPrint (see src/lib/printArea.ts). */
  minMarginIn?: number;
  /** Parent utility actions tucked inside the drawer to keep the main screen kid-focused. */
  showPaperPreview: boolean;
  onTogglePaperPreview: (next: boolean) => void;
  showCalibrationPreview: boolean;
  onToggleCalibrationPreview: () => void;
  onPrintCalibration: () => void;
  sheetStats: {
    sentences: number;
    words: number;
    pages: number;
  };
  soundEnabled: boolean;
  onToggleSound: (next: boolean) => void;
  earnedStickerCount: number;
  totalStickerCount: number;
  onResetStickers: () => void;
}

const MODE_LABELS: Record<RowMode, string> = {
  trace: 'Trace',
  copy: 'Copy',
  boxes: 'Boxes only',
};

function ToggleRow({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label
      className={`flex min-h-11 items-center justify-between gap-3 py-1 ${
        disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'
      }`}
    >
      <div className="min-w-0">
        <div className="text-sm font-medium" style={{ color: 'var(--text)' }}>
          {label}
        </div>
        {hint && (
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {hint}
          </div>
        )}
      </div>
      <span
        className="ui-switch-track"
        data-checked={checked}
        data-disabled={Boolean(disabled)}
      >
        <input
          type="checkbox"
          className="sr-only"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="ui-switch-thumb" aria-hidden="true" />
      </span>
    </label>
  );
}

function SectionHeading({ children }: { children: string }) {
  return (
    <h3
      className="text-[11px] font-bold uppercase tracking-wider"
      style={{ color: 'var(--text-subtle)' }}
    >
      {children}
    </h3>
  );
}

export function SettingsDrawer({
  open,
  settings,
  onChange,
  onClose,
  minMarginIn,
  showPaperPreview,
  onTogglePaperPreview,
  showCalibrationPreview,
  onToggleCalibrationPreview,
  onPrintCalibration,
  sheetStats,
  soundEnabled,
  onToggleSound,
  earnedStickerCount,
  totalStickerCount,
  onResetStickers,
}: SettingsDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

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
      className="no-print ui-drawer-backdrop fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Parent settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ui-drawer-panel flex h-full w-full max-w-md flex-col shadow-2xl safe-top safe-bottom">
        {/* Sticky Drawer Header */}
        <div
          className="flex shrink-0 items-center justify-between gap-3 px-5 py-4"
          style={{
            backgroundColor: 'var(--surface)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div>
            <h2 className="text-lg font-bold tracking-tight">Parent Settings</h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              All dimensions are physical inches on US Letter paper.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ui-btn ui-btn-secondary flex min-h-11 min-w-11 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold"
          >
            <span>Done</span>
            <CloseIcon size={16} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-5 text-sm">
          {/* Current Sheet Summary & Parent Tools */}
          <section
            className="flex flex-col gap-3 rounded-2xl border p-4"
            style={{ backgroundColor: 'var(--surface-subtle)', borderColor: 'var(--border)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SectionHeading>Parent tools</SectionHeading>
              <span
                className="tabular-nums text-xs font-medium"
                style={{ color: 'var(--text-muted)' }}
              >
                {sheetStats.sentences} {sheetStats.sentences === 1 ? 'sentence' : 'sentences'} ·{' '}
                {sheetStats.words} {sheetStats.words === 1 ? 'word' : 'words'} · {sheetStats.pages}{' '}
                {sheetStats.pages === 1 ? 'page' : 'pages'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPrintCalibration();
                }}
                className="ui-btn ui-btn-primary flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
              >
                <PrinterIcon size={15} />
                <span>Print Calibration</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onToggleCalibrationPreview();
                  onClose();
                }}
                className={`ui-btn flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold ${
                  showCalibrationPreview ? 'ui-btn-soft' : 'ui-btn-secondary'
                }`}
              >
                <RulerIcon size={15} />
                <span>{showCalibrationPreview ? 'Back to Sheet' : 'Preview Calibration'}</span>
              </button>

              <a
                href="/?compare"
                className="ui-btn ui-btn-secondary flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
              >
                <ColumnsIcon size={15} />
                <span>Compare Lines</span>
              </a>

              <a
                href="/?startdots"
                className="ui-btn ui-btn-secondary flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
              >
                <DotsGridIcon size={15} />
                <span>Start-Dot Chart</span>
              </a>
            </div>

            <div className="pt-1" style={{ borderTop: '1px solid var(--border)' }}>
              <ToggleRow
                label="Show paper preview"
                hint="Show full US Letter paper pages below the boxes"
                checked={showPaperPreview}
                onChange={onTogglePaperPreview}
              />
            </div>
          </section>

          {/* Box Size */}
          <section
            className="flex flex-col gap-3 rounded-2xl border p-4"
            style={{ backgroundColor: 'var(--surface-subtle)', borderColor: 'var(--border)' }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <SectionHeading>Box size (x-height)</SectionHeading>
              <span
                className="tabular-nums rounded-md px-2 py-0.5 font-mono text-xs font-semibold"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-soft-text)' }}
              >
                {settings.xHeightIn.toFixed(2)}&quot; · tall{' '}
                {(settings.xHeightIn * ASCENDER_MULT).toFixed(2)}&quot;
              </span>
            </div>
            <div className="ui-tray grid grid-cols-4 gap-1 rounded-xl p-1">
              {SIZE_PRESETS.map((p) => {
                const active = Math.abs(settings.xHeightIn - p.xHeightIn) < 0.005;
                return (
                  <button
                    key={p.id}
                    type="button"
                    data-active={active}
                    aria-pressed={active}
                    onClick={() => update({ xHeightIn: p.xHeightIn })}
                    className="ui-btn ui-seg-item ui-seg-item-accent tabular-nums min-h-11 rounded-lg px-1.5 py-1 text-center text-xs font-semibold"
                  >
                    <div>{p.shortLabel}</div>
                    <div className="font-normal opacity-85">{p.xHeightIn.toFixed(2)}&quot;</div>
                  </button>
                );
              })}
            </div>
            <input
              id="slider-xheight"
              aria-label="Box size x-height in inches"
              type="range"
              min={0.25}
              max={0.7}
              step={0.01}
              value={settings.xHeightIn}
              onChange={(e) => update({ xHeightIn: Number(e.target.value) })}
              className="ui-range w-full"
            />
          </section>

          {/* Repeat Rows */}
          <section
            className="flex flex-col gap-3 rounded-2xl border p-4"
            style={{ backgroundColor: 'var(--surface-subtle)', borderColor: 'var(--border)' }}
          >
            <SectionHeading>Repeat rows per line</SectionHeading>
            <div className="flex flex-wrap gap-1.5">
              {REPEAT_PRESETS.map((preset) => {
                const active =
                  preset.rowModes.length === settings.rowModes.length &&
                  preset.rowModes.every((m, i) => m === settings.rowModes[i]);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => update({ rowModes: [...preset.rowModes] })}
                    className={`ui-btn min-h-10 rounded-lg px-3 py-1 text-xs font-semibold ${
                      active ? 'ui-btn-primary' : 'ui-btn-secondary'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Number of rows
              </span>
              <div className="ui-tray inline-flex gap-1 rounded-lg p-0.5">
                {[1, 2, 3].map((n) => {
                  const active = settings.rowModes.length === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      data-active={active}
                      onClick={() => setRowCount(n)}
                      className="ui-btn ui-seg-item min-h-8 min-w-9 rounded-md px-2 text-xs font-semibold"
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {settings.rowModes.map((mode, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Row {idx + 1}
                  </span>
                  <div className="ui-tray inline-flex gap-0.5 rounded-lg p-0.5">
                    {(['trace', 'copy', 'boxes'] as RowMode[]).map((m) => {
                      const active = mode === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          data-active={active}
                          onClick={() => setRowModeAt(idx, m)}
                          className="ui-btn ui-seg-item ui-seg-item-accent min-h-8 rounded-md px-2.5 text-xs font-semibold"
                        >
                          {MODE_LABELS[m]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Page Layout */}
          <section
            className="flex flex-col gap-3 rounded-2xl border p-4"
            style={{ backgroundColor: 'var(--surface-subtle)', borderColor: 'var(--border)' }}
          >
            <SectionHeading>Page layout</SectionHeading>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold">Orientation</span>
                <div className="ui-tray grid grid-cols-2 gap-1 rounded-xl p-1">
                  {(['portrait', 'landscape'] as PageOrientation[]).map((ori) => {
                    const active = settings.orientation === ori;
                    return (
                      <button
                        key={ori}
                        type="button"
                        data-active={active}
                        onClick={() => update({ orientation: ori })}
                        className="ui-btn ui-seg-item ui-seg-item-accent min-h-9 rounded-lg px-2 text-xs font-semibold capitalize"
                      >
                        {ori}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="slider-margin" className="font-semibold">
                    Margins
                  </label>
                  <span className="tabular-nums font-mono" style={{ color: 'var(--text-muted)' }}>
                    {settings.marginIn.toFixed(2)} in
                  </span>
                </div>
                <input
                  id="slider-margin"
                  type="range"
                  min={0.4}
                  max={0.75}
                  step={0.05}
                  value={settings.marginIn}
                  onChange={(e) => update({ marginIn: Number(e.target.value) })}
                  className="ui-range mt-1 w-full"
                />
              </div>
            </div>
            {minMarginIn !== undefined && (
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                On iPad, sheets use wider margins (at least {minMarginIn.toFixed(2)} in sides,{' '}
                {IOS_PRINT_MARGIN_Y_IN.toFixed(2)} in top and bottom) so AirPrint prints boxes at
                true size.
              </p>
            )}
          </section>

          {/* Fine Spacing & Letter Style */}
          <section
            className="flex flex-col gap-3.5 rounded-2xl border p-4"
            style={{ backgroundColor: 'var(--surface-subtle)', borderColor: 'var(--border)' }}
          >
            <SectionHeading>Spacing &amp; letters</SectionHeading>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="slider-border" className="font-semibold">
                  Border weight
                </label>
                <span className="tabular-nums font-mono" style={{ color: 'var(--text-muted)' }}>
                  {settings.borderWeightPt.toFixed(2)} pt
                </span>
              </div>
              <input
                id="slider-border"
                type="range"
                min={1.0}
                max={4.0}
                step={0.25}
                value={settings.borderWeightPt}
                onChange={(e) => update({ borderWeightPt: Number(e.target.value) })}
                className="ui-range w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="slider-wordgap" className="font-semibold">
                  Word gap
                </label>
                <span className="tabular-nums font-mono" style={{ color: 'var(--text-muted)' }}>
                  {settings.wordGapMult.toFixed(2)} × H
                </span>
              </div>
              <input
                id="slider-wordgap"
                type="range"
                min={0.5}
                max={1.6}
                step={0.05}
                value={settings.wordGapMult}
                onChange={(e) => update({ wordGapMult: Number(e.target.value) })}
                className="ui-range w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="slider-linegap" className="font-semibold">
                  Line gap
                </label>
                <span className="tabular-nums font-mono" style={{ color: 'var(--text-muted)' }}>
                  {settings.lineGapMult.toFixed(2)} × H
                </span>
              </div>
              <input
                id="slider-linegap"
                type="range"
                min={0.3}
                max={1.2}
                step={0.05}
                value={settings.lineGapMult}
                onChange={(e) => update({ lineGapMult: Number(e.target.value) })}
                className="ui-range w-full"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <label htmlFor="slider-modelfont" className="font-semibold">
                  Model word size (Copy mode)
                </label>
                <span className="tabular-nums font-mono" style={{ color: 'var(--text-muted)' }}>
                  {Math.round(settings.modelFontScale * 100)}%
                </span>
              </div>
              <input
                id="slider-modelfont"
                type="range"
                min={0.75}
                max={1.35}
                step={0.05}
                value={settings.modelFontScale}
                onChange={(e) => update({ modelFontScale: Number(e.target.value) })}
                className="ui-range w-full"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold">Model words (Copy mode)</span>
              <div
                className="ui-tray grid grid-cols-2 gap-1 rounded-xl p-1"
                role="group"
                aria-label="Model word position"
              >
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
                      data-active={active}
                      aria-pressed={active}
                      onClick={() => update({ modelPosition: p.id })}
                      className="ui-btn ui-seg-item ui-seg-item-accent min-h-10 rounded-lg px-2 text-xs font-semibold"
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <span className="text-xs font-semibold">Trace letters (Trace mode)</span>
              <div
                className="ui-tray grid grid-cols-2 gap-1 rounded-xl p-1"
                role="group"
                aria-label="Trace letter style"
              >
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
                      data-active={active}
                      aria-pressed={active}
                      onClick={() => update({ traceStyle: t.id })}
                      className="ui-btn ui-seg-item ui-seg-item-accent min-h-10 rounded-lg px-2 text-xs font-semibold"
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <ToggleRow
                label="Start dots"
                hint="Show where each stroke begins (outline letters)"
                checked={settings.startDotsOn}
                disabled={settings.traceStyle !== 'outline'}
                onChange={(checked) => update({ startDotsOn: checked })}
              />

              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Check letterforms on the{' '}
                <a href="/?startdots" className="font-medium underline" style={{ color: 'var(--accent)' }}>
                  start-dot chart
                </a>
                , or print 3 sizes side by side on the{' '}
                <a href="/?compare" className="font-medium underline" style={{ color: 'var(--accent)' }}>
                  line comparison page
                </a>
                .
              </p>
            </div>
          </section>

          {/* Visual Cues & Header */}
          <section
            className="flex flex-col gap-2 rounded-2xl border p-4"
            style={{ backgroundColor: 'var(--surface-subtle)', borderColor: 'var(--border)' }}
          >
            <SectionHeading>Sheet guides &amp; header</SectionHeading>
            <div className="flex flex-col divide-y" style={{ borderColor: 'var(--border)' }}>
              <ToggleRow
                label="Dashed baseline"
                hint="Bottom writing line"
                checked={settings.showBaseline}
                onChange={(checked) => update({ showBaseline: checked })}
              />
              <ToggleRow
                label="Dashed middle line"
                hint="50% x-height guide"
                checked={settings.showMidLine}
                onChange={(checked) => update({ showMidLine: checked })}
              />
              <ToggleRow
                label="Dashed top line"
                hint="Tall letter guide"
                checked={settings.showTopLine}
                onChange={(checked) => update({ showTopLine: checked })}
              />
              <ToggleRow
                label="Name / Date header"
                hint="Printed at top of page 1"
                checked={settings.showHeader}
                onChange={(checked) => update({ showHeader: checked })}
              />
            </div>

            <div className="flex flex-col gap-1.5 pt-2">
              <label
                htmlFor="input-sheet-title"
                className="text-xs font-medium"
                style={{ color: 'var(--text-muted)' }}
              >
                Optional sheet title (page 1)
              </label>
              <input
                id="input-sheet-title"
                type="text"
                value={settings.headerTitle}
                onChange={(e) => update({ headerTitle: e.target.value })}
                placeholder="Leave blank for clean sheet"
                className="ui-input min-h-11 rounded-xl px-3.5 text-sm"
              />
            </div>
          </section>

          {/* Case Handling */}
          <section
            className="flex flex-col gap-2.5 rounded-2xl border p-4"
            style={{ backgroundColor: 'var(--surface-subtle)', borderColor: 'var(--border)' }}
          >
            <SectionHeading>Case on printed sheet</SectionHeading>
            <div className="ui-tray grid grid-cols-3 gap-1 rounded-xl p-1">
              {(
                [
                  { id: 'as-typed', label: 'As typed' },
                  { id: 'lowercase', label: 'lowercase' },
                  { id: 'sentence-case', label: 'Sentence' },
                ] as Array<{ id: CaseTransform; label: string }>
              ).map((c) => {
                const active = settings.caseTransform === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    data-active={active}
                    onClick={() => update({ caseTransform: c.id })}
                    className="ui-btn ui-seg-item ui-seg-item-accent min-h-10 rounded-lg px-2 text-xs font-semibold"
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Applies to the sheet only — your original text is never modified.
            </p>
          </section>

          {/* Privacy & Dictation Note */}
          <section
            className="flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--text-muted)',
            }}
          >
            <InfoIcon size={16} className="mt-0.5 shrink-0" />
            <div>
              <strong style={{ color: 'var(--text)' }}>Privacy &amp; dictation:</strong> Settings
              and text stay in this browser only (no server, account, or tracking). When browser
              speech recognition is used, audio is processed by the browser vendor
              (Microsoft/Google/Apple), not by this app; this app stores no audio and sends nothing
              anywhere else. Typing always works. OS dictation into the text box is also fully
              supported: on Windows, <strong>Win + H</strong> voice typing; on iPad, tap the text
              box and use the <strong>microphone key</strong> on the keyboard (Apple processes that
              audio). On iPad, the Safari tab and the Home Screen app keep separate saved text and
              settings.
            </div>
          </section>

          {/* Kid Studio: Sound effects & Sticker collection */}
          <section
            className="flex flex-col gap-3 rounded-2xl border p-4"
            style={{ backgroundColor: 'var(--surface-subtle)', borderColor: 'var(--border)' }}
          >
            <SectionHeading>Sound &amp; stickers</SectionHeading>
            <ToggleRow
              label="Sound effects"
              hint="Play chimes for world switches, dice, and stickers"
              checked={soundEnabled}
              onChange={onToggleSound}
            />
            <div
              className="flex items-center justify-between gap-3 pt-2"
              style={{ borderTop: '1px solid var(--border)' }}
            >
              <div>
                <div className="text-sm font-medium" style={{ color: 'var(--text)' }}>
                  Sticker collection
                </div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {earnedStickerCount} of {totalStickerCount} stickers earned
                </div>
              </div>
              <button
                type="button"
                onClick={onResetStickers}
                disabled={earnedStickerCount === 0}
                className="ui-btn ui-btn-secondary min-h-11 rounded-xl px-3.5 text-xs font-semibold disabled:opacity-45"
              >
                Reset stickers
              </button>
            </div>
          </section>

          {/* Reset */}
          <button
            type="button"
            onClick={() =>
              onChange({ ...DEFAULT_SETTINGS, rowModes: [...DEFAULT_SETTINGS.rowModes] })
            }
            className="ui-btn ui-btn-danger min-h-11 rounded-xl px-4 text-sm font-semibold"
          >
            Reset all settings to defaults
          </button>

          {/* Build stamp lives inside Parents drawer only */}
          <div
            data-build-stamp="true"
            className="pt-1 text-center text-xs"
            style={{ color: 'var(--text-subtle)' }}
          >
            Build {__BUILD_INFO__}
          </div>
        </div>
      </div>
    </div>
  );
}
