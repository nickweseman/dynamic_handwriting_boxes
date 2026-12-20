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
          {/* Speech & Text input card */}
          <section
            className="rounded-2xl border p-4 shadow-sm sm:p-5"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
            }}
          >
            {/* Kid-facing Speech + Read-Back Bar */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {isListening ? (
                  <>
                    <button
                      type="button"
                      onClick={stopDictation}
                      className="flex min-h-14 min-w-14 items-center gap-2.5 rounded-xl px-5 text-base font-bold shadow-sm"
                      style={{
                        backgroundColor: 'var(--recording)',
                        color: 'var(--recording-text)',
                      }}
                    >
                      <span
                        className="inline-block h-3 w-3 animate-pulse rounded-full"
                        style={{ backgroundColor: 'var(--recording-text)' }}
                        aria-hidden="true"
                      />
                      <span>Listening… Tap to Stop</span>
                    </button>
                    <button
                      type="button"
                      onClick={cancelDictation}
                      className="min-h-14 min-w-12 rounded-xl px-4 text-sm font-bold"
                      style={{
                        backgroundColor: 'var(--surface-subtle)',
                        border: '1px solid var(--border-strong)',
                        color: 'var(--text)',
                      }}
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
                        className="min-h-14 min-w-14 rounded-xl px-5 text-base font-bold shadow-sm"
                        style={{
                          backgroundColor: 'var(--accent)',
                          color: 'var(--accent-text)',
                        }}
                      >
                        Speak (Append)
                      </button>
                      <button
                        type="button"
                        onClick={() => startDictation('replace')}
                        className="min-h-14 min-w-14 rounded-xl px-4 text-base font-bold"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent-soft-text)',
                          border: '1px solid var(--accent)',
                        }}
                      >
                        Speak (Replace)
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startDictation('replace')}
                      className="min-h-14 min-w-14 rounded-xl px-6 text-base font-bold shadow-sm"
                      style={{
                        backgroundColor: 'var(--accent)',
                        color: 'var(--accent-text)',
                      }}
                    >
                      Speak
                    </button>
                  )
                ) : (
                  <span
                    className="rounded-xl px-3 py-2 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--surface-subtle)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    Mic button unavailable here — type, paste, or use {osDictationPhrase()}.
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {ttsSupported && (
                  <button
                    type="button"
                    onClick={handleReadAll}
                    disabled={!sheet.text.trim()}
                    className="min-h-12 min-w-12 rounded-xl px-4 text-sm font-bold disabled:opacity-40"
                    style={{
                      backgroundColor: isSpeakingAll
                        ? 'var(--accent)'
                        : 'var(--accent-soft)',
                      color: isSpeakingAll
                        ? 'var(--accent-text)'
                        : 'var(--accent-soft-text)',
                    }}
                  >
                    {isSpeakingAll ? 'Stop Reading' : 'Read Aloud'}
                  </button>
                )}

                {undoSnapshot !== null && (
                  <button
                    type="button"
                    onClick={handleUndo}
                    className="min-h-12 rounded-xl px-3.5 text-sm font-semibold"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-soft-text)',
                    }}
                  >
                    {undoSnapshot.label}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleClear}
                  disabled={!sheet.text || isListening}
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

            {/* Live listening guidance / interim transcript */}
            {isListening && (
              <div
                role="status"
                aria-live="polite"
                className="mb-3 rounded-xl border px-3.5 py-2.5 text-sm"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent)',
                  color: 'var(--accent-soft-text)',
                }}
              >
                {interimText ? (
                  <span>
                    Hearing: <em>{interimText}</em>
                  </span>
                ) : (
                  <span>
                    Listening ({dictationModeRef.current === 'append' ? 'adding to text' : 'replacing text'}) — speak your sentence, then tap <strong>Stop</strong> when done.
                  </span>
                )}
              </div>
            )}

            {/* Speech error or gentle notice banner (never blocks typing or printing) */}
            {speechBanner && (
              <div
                role={speechBanner.kind === 'error' ? 'alert' : 'status'}
                className="mb-3 flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm"
                style={{
                  backgroundColor:
                    speechBanner.kind === 'error' ? 'var(--warning-bg)' : 'var(--surface-subtle)',
                  borderColor:
                    speechBanner.kind === 'error' ? 'var(--warning-border)' : 'var(--border)',
                  color:
                    speechBanner.kind === 'error' ? 'var(--warning-text)' : 'var(--text)',
                }}
              >
                <span>{speechBanner.message}</span>
                <button
                  type="button"
                  onClick={() => setSpeechBanner(null)}
                  className="min-h-12 min-w-12 shrink-0 rounded-lg px-3 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--surface)',
                    border: '1px solid var(--border)',
                    color: 'var(--text)',
                  }}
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
              className="w-full resize-y rounded-xl border p-3.5 text-xl leading-relaxed focus:outline-none focus:ring-2"
              style={{
                backgroundColor: 'var(--surface-subtle)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text)',
                fontFamily: 'var(--font-model)',
              }}
            />

            {/* iPad: OS dictation is a first-class input path (works in Safari and Home Screen app) */}
            {isIpad && (
              <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
                Tip: tap in the box, then tap the <strong>microphone key</strong> on the iPad keyboard
                to dictate.
              </p>
            )}

            {/* Tap-a-word read-back strip */}
            {ttsSupported && wordTokens.some((t) => t.speakable) && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5" aria-label="Tap a word to hear it">
                <span className="mr-1 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Tap a word to hear it:
                </span>
                {wordTokens.map((token, idx) => {
                  if (!token.speakable) return null;
                  const active = activeWordIdx === idx;
                  return (
                    <button
                      key={`${idx}-${token.text}`}
                      type="button"
                      onClick={() => handleSpeakWord(token.text, idx)}
                      className="min-h-12 min-w-12 rounded-lg px-3 py-1 text-lg font-medium"
                      style={{
                        backgroundColor: active ? 'var(--accent)' : 'var(--surface-subtle)',
                        color: active ? 'var(--accent-text)' : 'var(--text)',
                        border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                        fontFamily: 'var(--font-model)',
                      }}
                    >
                      {token.text}
                    </button>
                  );
                })}
              </div>
            )}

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
                    onContextMenu={(e) => e.preventDefault()}
                    className="min-h-12 rounded-xl px-4 text-sm font-semibold select-none"
                    style={{
                      WebkitTouchCallout: 'none',
                      WebkitUserSelect: 'none',
                      backgroundColor: peekActive ? 'var(--accent)' : 'var(--accent-soft)',
                      color: peekActive ? 'var(--accent-text)' : 'var(--accent-soft-text)',
                    }}
                  >
                    Hold to Peek
                  </button>
                )}

                <a
                  href="/?startdots"
                  className="flex min-h-12 items-center rounded-xl px-3.5 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--surface-subtle)',
                    color: 'var(--text)',
                    border: '1px solid var(--border)',
                  }}
                >
                  Start-Dot Chart
                </a>

                <a
                  href="/?compare"
                  className="flex min-h-12 items-center rounded-xl px-3.5 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--surface-subtle)',
                    color: 'var(--text)',
                    border: '1px solid var(--border)',
                  }}
                >
                  Compare Lines
                </a>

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
                        Speak above, or type / paste a sentence to generate your letter boxes.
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
            style={{ color: 'var(--text-muted)' }}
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
                cropIn={
                  isIpad
                    ? sheetPrintCrop(page)
                    : undefined
                }
              />
            </div>
          ))
        )}
      </div>
    </>
  );
}
