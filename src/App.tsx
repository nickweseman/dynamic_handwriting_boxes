import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  layoutDocument,
  type LayoutOptions,
  SIZE_PRESETS,
  type RowMode,
  type Sheet,
  type SheetSettings,
} from './engine/index.ts';
import { CalibrationSvg } from './components/CalibrationSvg.tsx';
import {
  AlertIcon,
  AppMark,
  ColumnsIcon,
  DotsGridIcon,
  EmptyBoxesIllustration,
  EyeIcon,
  MicIcon,
  PrinterIcon,
  RulerIcon,
  SlidersIcon,
  SpeakerIcon,
  StopCircleIcon,
  TrashIcon,
  UndoIcon,
} from './components/Icons.tsx';
import { SettingsDrawer } from './components/SettingsDrawer.tsx';
import { SheetSvg } from './components/SheetSvg.tsx';
import {
  createSpeechController,
  isSpeechRecognitionSupported,
  type SpeechController,
  type SpeechState,
} from './lib/speech.ts';
import { loadSheet, saveSheet } from './lib/storage.ts';
import {
  isTtsSupported,
  speakText,
  stopSpeaking,
  tokenizeForReadBack,
} from './lib/tts.ts';
import { detectDictationPlatform, osDictationPhrase } from './lib/platform.ts';
import {
  CALIBRATION_PRINT_CROP_IN,
  IOS_PRINT_MARGIN_IN,
  iosLayoutOptions,
  iosLayoutSettings,
  sheetPrintCrop,
} from './lib/printArea.ts';

const QUICK_MODES: ReadonlyArray<{ id: string; label: string; rowModes: RowMode[] }> = [
  { id: 'trace-copy', label: 'Trace → Copy', rowModes: ['trace', 'copy'] },
  { id: 'trace', label: 'Trace', rowModes: ['trace'] },
  { id: 'copy', label: 'Copy', rowModes: ['copy'] },
  { id: 'boxes', label: 'Boxes only', rowModes: ['boxes'] },
];

type PrintTarget = 'sheet' | 'calibration';
type DictationMode = 'append' | 'replace';

interface UndoSnapshot {
  text: string;
  label: 'Undo Clear' | 'Undo Dictation';
}

function joinDictationChunk(existing: string, chunk: string): string {
  const trimmedExisting = existing.trimEnd();
  if (!trimmedExisting) return chunk;
  const separator = /[\s\n]$/.test(existing) ? '' : ' ';
  return `${trimmedExisting}${separator}${chunk}`;
}

export function App() {
  const [sheet, setSheet] = useState<Sheet>(() => loadSheet());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [peekActive, setPeekActive] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<UndoSnapshot | null>(null);
  const [printTarget, setPrintTarget] = useState<PrintTarget>('sheet');
  const [showCalibrationPreview, setShowCalibrationPreview] = useState(false);

  // Speech recognition state
  const speechSupported = useMemo(() => isSpeechRecognitionSupported(), []);
  const isIpad = useMemo(() => detectDictationPlatform() === 'ipad', []);
  const [speechState, setSpeechState] = useState<SpeechState>('idle');
  const [interimText, setInterimText] = useState('');
  const [speechBanner, setSpeechBanner] = useState<{
    kind: 'error' | 'notice';
    message: string;
  } | null>(null);

  // Refs for dictation session (append vs replace + cancel restore)
  const speechCtrlRef = useRef<SpeechController | null>(null);
  const preDictationTextRef = useRef<string>('');
  const dictationModeRef = useRef<DictationMode>('append');
  const hasCommittedChunkInSessionRef = useRef<boolean>(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Read-back (TTS) state
  const ttsSupported = useMemo(() => isTtsSupported(), []);
  const [isSpeakingAll, setIsSpeakingAll] = useState(false);
  const [activeWordIdx, setActiveWordIdx] = useState<number | null>(null);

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

  // Initialize speech controller once
  useEffect(() => {
    const ctrl = createSpeechController({
      onStateChange: (next) => {
        setSpeechState(next);
        if (next === 'idle') {
          setInterimText('');
        }
      },
      onInterim: (text) => {
        setInterimText(text);
      },
      onFinal: (chunk) => {
        setSpeechBanner(null);
        setSheet((prev) => {
          setUndoSnapshot({ text: prev.text, label: 'Undo Dictation' });
          let nextText: string;
          if (dictationModeRef.current === 'replace' && !hasCommittedChunkInSessionRef.current) {
            nextText = chunk;
          } else {
            nextText = joinDictationChunk(prev.text, chunk);
          }
          hasCommittedChunkInSessionRef.current = true;
          return { ...prev, text: nextText };
        });
      },
      onNotice: (message) => {
        setSpeechBanner({ kind: 'notice', message });
      },
      onError: (message) => {
        setSpeechBanner({ kind: 'error', message });
      },
    });

    speechCtrlRef.current = ctrl;
    return () => {
      ctrl.destroy();
      speechCtrlRef.current = null;
      stopSpeaking();
    };
  }, []);

  // iPad: iOS AirPrint only prints true size inside ~7.5 × 9.5 in, so lay out with wider margins
  // and print each page cropped to its content box (see src/lib/printArea.ts).
  const layoutSettings = useMemo(
    () => (isIpad ? iosLayoutSettings(sheet.settings) : sheet.settings),
    [isIpad, sheet.settings],
  );

  const layoutOptions = useMemo<LayoutOptions>(
    () => (isIpad ? iosLayoutOptions(sheet.settings) : {}),
    [isIpad, sheet.settings],
  );

  const layout = useMemo(
    () => layoutDocument(sheet.text, layoutSettings, layoutOptions),
    [sheet.text, layoutSettings, layoutOptions],
  );

  const wordTokens = useMemo(() => tokenizeForReadBack(sheet.text), [sheet.text]);
  const hasBoxesOnlyRow = sheet.settings.rowModes.includes('boxes');
  const isListening = speechState !== 'idle';

  const updateText = (nextText: string) => {
    setUndoSnapshot(null);
    setSheet((prev) => ({ ...prev, text: nextText }));
  };

  const updateSettings = (nextSettings: SheetSettings) => {
    setSheet((prev) => ({ ...prev, settings: nextSettings }));
  };

  const startDictation = (mode: DictationMode) => {
    if (!speechCtrlRef.current || !speechSupported) {
      setSpeechBanner({
        kind: 'notice',
        message: `Speech recognition is not available in this browser. Type, paste, or use ${osDictationPhrase()}.`,
      });
      textareaRef.current?.focus();
      return;
    }
    stopSpeaking();
    setIsSpeakingAll(false);
    setActiveWordIdx(null);
    setSpeechBanner(null);
    preDictationTextRef.current = sheet.text;
    dictationModeRef.current = mode;
    hasCommittedChunkInSessionRef.current = false;
    speechCtrlRef.current.start();
  };

  const stopDictation = () => {
    speechCtrlRef.current?.stop();
  };

  const cancelDictation = () => {
    speechCtrlRef.current?.cancel();
    setInterimText('');
    setSpeechBanner(null);
    // Restore exact pre-dictation text so Cancel never loses existing text
    if (hasCommittedChunkInSessionRef.current) {
      setSheet((prev) => ({ ...prev, text: preDictationTextRef.current }));
      hasCommittedChunkInSessionRef.current = false;
    }
  };

  const handleClear = () => {
    if (!sheet.text.trim()) return;
    if (sheet.text.length >= 40) {
      const ok = window.confirm('Clear all text from the sheet?');
      if (!ok) return;
    }
    stopSpeaking();
    setIsSpeakingAll(false);
    setActiveWordIdx(null);
    setUndoSnapshot({ text: sheet.text, label: 'Undo Clear' });
    setSheet((prev) => ({ ...prev, text: '' }));
  };

  const handleUndo = () => {
    if (!undoSnapshot) return;
    setSheet((prev) => ({ ...prev, text: undoSnapshot.text }));
    setUndoSnapshot(null);
  };

  const handleReadAll = () => {
    if (!ttsSupported) return;
    if (isSpeakingAll) {
      stopSpeaking();
      setIsSpeakingAll(false);
      setActiveWordIdx(null);
      return;
    }
    if (!sheet.text.trim()) return;
    setActiveWordIdx(null);
    speakText(sheet.text, {
      onStart: () => setIsSpeakingAll(true),
      onEnd: () => setIsSpeakingAll(false),
      onError: (msg) => {
        setIsSpeakingAll(false);
        setSpeechBanner({ kind: 'notice', message: msg });
      },
    });
  };

  const handleSpeakWord = (word: string, tokenIdx: number) => {
    if (!ttsSupported || !word.trim()) return;
    setIsSpeakingAll(false);
    speakText(word, {
      onStart: () => setActiveWordIdx(tokenIdx),
      onEnd: () => setActiveWordIdx((cur) => (cur === tokenIdx ? null : cur)),
      onError: () => setActiveWordIdx(null),
    });
  };

  const triggerPrint = (target: PrintTarget) => {
    if (isListening) {
      speechCtrlRef.current?.stop();
    }
    stopSpeaking();
    setIsSpeakingAll(false);
    setActiveWordIdx(null);
    if (isIpad) {
      // iOS Safari only allows window.print() inside the tap itself; printing after
      // requestAnimationFrame shows "blocked from automatically printing" every time.
      // flushSync commits the print target and @page size to the DOM synchronously first.
      flushSync(() => setPrintTarget(target));
      window.print();
      return;
    }
    setPrintTarget(target);
    // PC/Edge (signed off in Phases 1-2): let React flush the print target & @page size first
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

  const modeSummary = sheet.settings.rowModes
    .map((m) => m[0].toUpperCase() + m.slice(1))
    .join(' → ');

  return (
    <>
      <style>{`@media print { @page { size: ${activePageSizeCss}; margin: 0; } }`}</style>

      {/* Screen UI */}
      <div className="no-print min-h-screen pb-20 safe-top safe-bottom">
        {/* Frosted sticky header */}
        <header className="ui-header sticky top-0 z-30">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 py-3 safe-x">
            <div className="flex min-w-0 items-center gap-3">
              <AppMark size={36} className="shrink-0" />
              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold tracking-tight sm:text-xl">
                  Handwriting Boxes
                </h1>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                  <span
                    className="tabular-nums rounded-md px-1.5 py-0.5 font-medium"
                    style={{
                      backgroundColor: 'var(--surface-subtle)',
                      color: 'var(--text-muted)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    x-height {sheet.settings.xHeightIn.toFixed(2)} in
                  </span>
                  <span
                    className="rounded-md px-1.5 py-0.5 font-medium"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-soft-text)',
                    }}
                  >
                    {modeSummary}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="ui-btn ui-btn-secondary flex min-h-12 min-w-12 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold sm:px-4"
              >
                <SlidersIcon size={17} />
                <span>Settings</span>
              </button>
              <button
                type="button"
                onClick={() => triggerPrint('sheet')}
                className="ui-btn ui-btn-primary flex min-h-12 min-w-12 items-center gap-2 rounded-xl px-4 text-base font-bold sm:px-5"
              >
                <PrinterIcon size={18} />
                <span>Print</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto flex max-w-5xl flex-col gap-6 py-5 safe-x">
          {/* Speech & Text Composer Card */}
          <section className="ui-card rounded-2xl p-4 sm:p-6">
            {/* Primary Voice + Read-Back Action Bar */}
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {isListening ? (
                  <>
                    <button
                      type="button"
                      onClick={stopDictation}
                      className="ui-btn ui-btn-recording flex min-h-14 min-w-14 items-center gap-2.5 rounded-xl px-5 text-base font-bold"
                    >
                      <StopCircleIcon size={20} />
                      <span>Listening… Tap to Stop</span>
                    </button>
                    <button
                      type="button"
                      onClick={cancelDictation}
                      className="ui-btn ui-btn-secondary min-h-14 min-w-12 rounded-xl px-4 text-sm font-semibold"
                    >
                      Cancel
                    </button>
                  </>
                ) : speechSupported ? (
                  sheet.text.trim().length > 0 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => startDictation('append')}
                        className="ui-btn ui-btn-primary flex min-h-14 min-w-14 items-center gap-2 rounded-xl px-5 text-base font-bold"
                      >
                        <MicIcon size={19} />
                        <span>Speak (Append)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => startDictation('replace')}
                        className="ui-btn ui-btn-soft flex min-h-14 min-w-14 items-center gap-2 rounded-xl px-4 text-base font-semibold"
                      >
                        <MicIcon size={18} />
                        <span>Replace</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startDictation('replace')}
                      className="ui-btn ui-btn-primary flex min-h-14 min-w-14 items-center gap-2.5 rounded-xl px-6 text-base font-bold"
                    >
                      <MicIcon size={20} />
                      <span>Speak</span>
                    </button>
                  )
                ) : (
                  <span
                    className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--surface-subtle)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <MicIcon size={15} />
                    <span>
                      Mic button unavailable here — type, paste, or use {osDictationPhrase()}.
                    </span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {ttsSupported && (
                  <button
                    type="button"
                    onClick={handleReadAll}
                    disabled={!sheet.text.trim()}
                    className={`ui-btn flex min-h-12 min-w-12 items-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-40 ${
                      isSpeakingAll ? 'ui-btn-primary' : 'ui-btn-soft'
                    }`}
                  >
                    {isSpeakingAll ? <StopCircleIcon size={17} /> : <SpeakerIcon size={17} />}
                    <span>{isSpeakingAll ? 'Stop Reading' : 'Read Aloud'}</span>
                  </button>
                )}

                {undoSnapshot !== null && (
                  <button
                    type="button"
                    onClick={handleUndo}
                    className="ui-btn ui-btn-soft flex min-h-12 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold"
                  >
                    <UndoIcon size={16} />
                    <span>{undoSnapshot.label}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleClear}
                  disabled={!sheet.text || isListening}
                  className="ui-btn ui-btn-secondary flex min-h-12 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold disabled:opacity-40"
                >
                  <TrashIcon size={16} />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {/* Live listening guidance / interim transcript */}
            {isListening && (
              <div
                role="status"
                aria-live="polite"
                className="mb-3.5 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent)',
                  color: 'var(--accent-soft-text)',
                }}
              >
                <span
                  className="inline-block h-2.5 w-2.5 shrink-0 animate-pulse rounded-full"
                  style={{ backgroundColor: 'var(--recording)' }}
                  aria-hidden="true"
                />
                {interimText ? (
                  <span>
                    Hearing: <em>{interimText}</em>
                  </span>
                ) : (
                  <span>
                    Listening (
                    {dictationModeRef.current === 'append' ? 'adding to text' : 'replacing text'})
                    — speak your sentence, then tap <strong>Stop</strong> when done.
                  </span>
                )}
              </div>
            )}

            {/* Speech error or gentle notice banner (never blocks typing or printing) */}
            {speechBanner && (
              <div
                role={speechBanner.kind === 'error' ? 'alert' : 'status'}
                className="mb-3.5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
                style={{
                  backgroundColor:
                    speechBanner.kind === 'error' ? 'var(--warning-bg)' : 'var(--surface-subtle)',
                  borderColor:
                    speechBanner.kind === 'error' ? 'var(--warning-border)' : 'var(--border)',
                  color:
                    speechBanner.kind === 'error' ? 'var(--warning-text)' : 'var(--text)',
                }}
              >
                <div className="flex items-start gap-2.5">
                  <AlertIcon size={18} className="mt-0.5 shrink-0" />
                  <span>{speechBanner.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSpeechBanner(null)}
                  className="ui-btn ui-btn-secondary min-h-10 shrink-0 rounded-lg px-3 text-xs font-semibold"
                >
                  Dismiss
                </button>
              </div>
            )}

            <label htmlFor="sheet-text" className="sr-only">
              Sentence or paragraph
            </label>
            <textarea
              ref={textareaRef}
              id="sheet-text"
              rows={3}
              value={sheet.text}
              onChange={(e) => updateText(e.target.value)}
              placeholder="Speak above, or type / paste a sentence here…"
              autoCorrect="off"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="ui-input w-full resize-y rounded-xl p-4 text-xl leading-relaxed"
              style={{ fontFamily: 'var(--font-model)' }}
            />

            {/* iPad: OS dictation is a first-class input path (works in Safari and Home Screen app) */}
            {isIpad && (
              <p className="mt-2 text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                Tip: tap in the box, then tap the <strong>microphone key</strong> on the iPad
                keyboard to dictate.
              </p>
            )}

            {/* Tap-a-word read-back strip */}
            {ttsSupported && wordTokens.some((t) => t.speakable) && (
              <div
                className="mt-3.5 flex flex-wrap items-center gap-1.5"
                aria-label="Tap a word to hear it"
              >
                <span
                  className="mr-1 inline-flex items-center gap-1 text-xs font-semibold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <SpeakerIcon size={14} />
                  <span>Tap a word:</span>
                </span>
                {wordTokens.map((token, idx) => {
                  if (!token.speakable) return null;
                  const active = activeWordIdx === idx;
                  return (
                    <button
                      key={`${idx}-${token.text}`}
                      type="button"
                      data-active={active}
                      onClick={() => handleSpeakWord(token.text, idx)}
                      className="ui-btn ui-word-chip min-h-12 min-w-12 rounded-xl px-3 py-1 text-lg font-medium"
                      style={{ fontFamily: 'var(--font-model)' }}
                    >
                      {token.text}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Kid-facing quick controls: Mode + Physical Size segmented trays */}
            <div className="mt-4 flex flex-col items-start gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div
                className="ui-tray flex w-full flex-wrap gap-1 rounded-xl p-1 sm:inline-flex sm:w-auto"
                role="group"
                aria-label="Practice mode"
              >
                {QUICK_MODES.map((m) => {
                  const active =
                    m.rowModes.length === sheet.settings.rowModes.length &&
                    m.rowModes.every((rm, i) => rm === sheet.settings.rowModes[i]);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      data-active={active}
                      aria-pressed={active}
                      onClick={() =>
                        updateSettings({ ...sheet.settings, rowModes: [...m.rowModes] })
                      }
                      className="ui-btn ui-seg-item ui-seg-item-accent min-h-12 min-w-12 flex-1 rounded-lg px-3.5 text-sm font-semibold sm:flex-none"
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>

              <div
                className="ui-tray flex w-full flex-wrap gap-1 rounded-xl p-1 sm:inline-flex sm:w-auto"
                role="group"
                aria-label="Box size presets"
              >
                {SIZE_PRESETS.map((p) => {
                  const active = Math.abs(sheet.settings.xHeightIn - p.xHeightIn) < 0.005;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      data-active={active}
                      aria-pressed={active}
                      onClick={() => updateSettings({ ...sheet.settings, xHeightIn: p.xHeightIn })}
                      className="ui-btn ui-seg-item tabular-nums min-h-12 min-w-12 flex-1 rounded-lg px-3 text-sm font-semibold sm:flex-none"
                    >
                      <span>{p.shortLabel}</span>{' '}
                      <span className="font-normal opacity-80">{p.xHeightIn.toFixed(2)}&quot;</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Secondary Utility Row: Stats + Peek + Parent Tools */}
            <div
              className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3.5 text-xs sm:text-sm"
              style={{ borderTop: '1px solid var(--border)', color: 'var(--text-muted)' }}
            >
              <div className="tabular-nums flex flex-wrap items-center gap-1.5">
                <strong style={{ color: 'var(--text)' }}>{layout.sentenceCount}</strong>
                <span>{layout.sentenceCount === 1 ? 'sentence' : 'sentences'}</span>
                <span aria-hidden="true">·</span>
                <strong style={{ color: 'var(--text)' }}>{layout.wordCount}</strong>
                <span>{layout.wordCount === 1 ? 'word' : 'words'}</span>
                <span aria-hidden="true">·</span>
                <strong style={{ color: 'var(--text)' }}>{layout.pages.length}</strong>
                <span>
                  {layout.pages.length === 1 ? 'page' : 'pages'} ({sheet.settings.orientation})
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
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
                    onContextMenu={(e) => e.preventDefault()}
                    className={`ui-btn flex min-h-12 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold select-none ${
                      peekActive ? 'ui-btn-primary' : 'ui-btn-soft'
                    }`}
                    style={{
                      WebkitTouchCallout: 'none',
                      WebkitUserSelect: 'none',
                    }}
                  >
                    <EyeIcon size={16} />
                    <span>Hold to Peek</span>
                  </button>
                )}

                <a
                  href="/?startdots"
                  className="ui-btn ui-btn-ghost flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold sm:text-sm"
                >
                  <DotsGridIcon size={15} />
                  <span>Start-Dot Chart</span>
                </a>

                <a
                  href="/?compare"
                  className="ui-btn ui-btn-ghost flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold sm:text-sm"
                >
                  <ColumnsIcon size={15} />
                  <span>Compare Lines</span>
                </a>

                <button
                  type="button"
                  onClick={() => setShowCalibrationPreview((v) => !v)}
                  className={`ui-btn flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold sm:text-sm ${
                    showCalibrationPreview ? 'ui-btn-soft' : 'ui-btn-ghost'
                  }`}
                >
                  <RulerIcon size={15} />
                  <span>{showCalibrationPreview ? 'Back to Sheet' : 'Calibration'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => triggerPrint('calibration')}
                  className="ui-btn ui-btn-secondary flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold sm:text-sm"
                >
                  <PrinterIcon size={15} />
                  <span>Print Calibration</span>
                </button>
              </div>
            </div>
          </section>

          {/* Warnings banner (e.g. long word split across lines) */}
          {layout.warnings.length > 0 && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm shadow-xs"
              style={{
                backgroundColor: 'var(--warning-bg)',
                borderColor: 'var(--warning-border)',
                color: 'var(--warning-text)',
              }}
            >
              <AlertIcon size={18} className="mt-0.5 shrink-0" />
              <div className="flex flex-col gap-1">
                {layout.warnings.map((w, idx) => (
                  <div key={idx}>
                    <strong>Note:</strong> {w.message} Box size was kept at{' '}
                    {sheet.settings.xHeightIn.toFixed(2)} in (never auto-shrunk).
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Live Paginated Paper Preview (or Calibration Preview) */}
          <section className="flex flex-col gap-7" aria-label="Sheet preview">
            {showCalibrationPreview ? (
              <div className="flex flex-col items-center gap-2.5">
                <div
                  className="rounded-full px-3 py-1 text-xs font-semibold tracking-wide"
                  style={{
                    backgroundColor: 'var(--surface)',
                    color: 'var(--text-muted)',
                    border: '1px solid var(--border)',
                  }}
                >
                  Calibration Page Preview · US Letter · 100% Scale Check
                </div>
                <div
                  className="w-full max-w-3xl overflow-hidden rounded-md"
                  style={{ boxShadow: 'var(--paper-shadow)' }}
                >
                  <CalibrationSvg settings={sheet.settings} className="preview-svg" />
                </div>
              </div>
            ) : (
              layout.pages.map((page) => (
                <div key={page.pageIndex} className="flex flex-col items-center gap-2.5">
                  <div
                    className="tabular-nums rounded-full px-3 py-1 text-xs font-semibold tracking-wide"
                    style={{
                      backgroundColor: 'var(--surface)',
                      color: 'var(--text-muted)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    Page {page.pageIndex + 1} of {layout.pages.length} · US Letter ({page.widthIn} ×{' '}
                    {page.heightIn} in)
                  </div>
                  <div
                    className="w-full max-w-3xl overflow-hidden rounded-md"
                    style={{ boxShadow: 'var(--paper-shadow)' }}
                  >
                    {layout.wordCount === 0 ? (
                      <div
                        className="flex aspect-[8.5/11] flex-col items-center justify-center gap-4 p-8 text-center"
                        style={{ backgroundColor: '#ffffff' }}
                      >
                        <EmptyBoxesIllustration />
                        <div className="max-w-sm space-y-1.5">
                          <p className="text-lg font-semibold" style={{ color: 'var(--text)' }}>
                            Ready for your sentence
                          </p>
                          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                            Tap <strong>Speak</strong> above, or type or paste a sentence, to
                            generate printable handwriting boxes.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <SheetSvg
                        page={page}
                        settings={layoutSettings}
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
            style={{ color: 'var(--text-subtle)' }}
          >
            Build {__BUILD_INFO__}
          </footer>
        </main>

        <SettingsDrawer
          open={settingsOpen}
          settings={sheet.settings}
          minMarginIn={isIpad ? IOS_PRINT_MARGIN_IN : undefined}
          onChange={updateSettings}
          onClose={() => setSettingsOpen(false)}
        />
      </div>

      {/* Exact inch-unit Print Output (hidden on screen, sole content when printing) */}
      <div className="print-only" aria-hidden="true">
        {printTarget === 'calibration' ? (
          <div className="print-page">
            <CalibrationSvg
              settings={sheet.settings}
              className="print-svg"
              cropIn={isIpad ? CALIBRATION_PRINT_CROP_IN : undefined}
            />
          </div>
        ) : (
          layout.pages.map((page) => (
            <div key={page.pageIndex} className="print-page">
              <SheetSvg
                page={page}
                settings={layoutSettings}
                className="print-svg"
                cropIn={isIpad ? sheetPrintCrop(page) : undefined}
              />
            </div>
          ))
        )}
      </div>
    </>
  );
}
