import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  layoutDocument,
  type LayoutOptions,
  type Sheet,
  type SheetSettings,
} from './engine/index.ts';
import { CalibrationSvg } from './components/CalibrationSvg.tsx';
import {
  AlertIcon,
  AppMark,
  EmptyBoxesIllustration,
  EyeIcon,
  LeafIcon,
  MicIcon,
  PrinterIcon,
  RocketIcon,
  SlidersIcon,
  SparklePlusIcon,
  SpeakerIcon,
  StopCircleIcon,
  SunIcon,
  TrashIcon,
  UndoIcon,
  WaveIcon,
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
  applyThemeToDocument,
  KID_THEMES,
  loadTheme,
  saveTheme,
  type ThemeId,
} from './lib/themes.ts';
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

type PrintTarget = 'sheet' | 'calibration';
type DictationMode = 'append' | 'replace';

interface UndoSnapshot {
  text: string;
  label: 'Undo Clear' | 'Undo Speaking';
}

function joinDictationChunk(existing: string, chunk: string): string {
  const trimmedExisting = existing.trimEnd();
  if (!trimmedExisting) return chunk;
  const separator = /[\s\n]$/.test(existing) ? '' : ' ';
  return `${trimmedExisting}${separator}${chunk}`;
}

function ThemeIcon({ id, size = 16 }: { id: ThemeId; size?: number }) {
  switch (id) {
    case 'ocean':
      return <WaveIcon size={size} />;
    case 'space':
      return <RocketIcon size={size} />;
    case 'dino':
      return <LeafIcon size={size} />;
    case 'sunshine':
      return <SunIcon size={size} />;
  }
}

export function App() {
  const [sheet, setSheet] = useState<Sheet>(() => loadSheet());
  const [theme, setTheme] = useState<ThemeId>(() => loadTheme());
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
    applyThemeToDocument(theme);
    saveTheme(theme);
  }, [theme]);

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
          setUndoSnapshot({ text: prev.text, label: 'Undo Speaking' });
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
  const hasText = sheet.text.trim().length > 0;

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
      const ok = window.confirm('Clear all text from your sheet?');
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

      {/* Kid Mode Screen UI */}
      <div className="no-print min-h-screen pb-20 safe-top safe-bottom">
        {/* Playful Frosted Header */}
        <header className="ui-header sticky top-0 z-30">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 py-3 safe-x">
            <div className="flex min-w-0 items-center gap-3">
              <AppMark size={42} className="shrink-0 drop-shadow-xs" />
              <div className="min-w-0">
                <h1 className="kid-font truncate text-xl font-bold tracking-tight sm:text-2xl">
                  Handwriting Boxes
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Parent settings and tools"
                className="ui-btn ui-btn-ghost flex min-h-12 min-w-12 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold sm:text-sm"
              >
                <SlidersIcon size={17} />
                <span className="hidden sm:inline">Parents</span>
              </button>

              <button
                type="button"
                onClick={() => triggerPrint('sheet')}
                className="kid-btn kid-btn-print flex min-h-13 min-w-13 items-center gap-2 rounded-2xl px-5 text-lg font-bold sm:px-6"
              >
                <PrinterIcon size={21} />
                <span>Print!</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto flex max-w-5xl flex-col gap-6 py-5 safe-x">
          {/* Theme Picker Strip — instant 1-tap studio colors */}
          <div
            className="flex flex-wrap items-center justify-center gap-2 sm:justify-between"
            role="radiogroup"
            aria-label="Pick a color theme"
          >
            <span
              className="kid-font hidden text-sm font-bold sm:inline"
              style={{ color: 'var(--text-muted)' }}
            >
              Pick your colors:
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {KID_THEMES.map((t) => {
                const active = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-active={active}
                    onClick={() => setTheme(t.id)}
                    className="kid-theme-pill kid-font flex min-h-11 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-bold"
                  >
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: t.swatch }}
                    >
                      <ThemeIcon id={t.id} size={14} />
                    </span>
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Kid Studio Card */}
          <section className="kid-card rounded-3xl p-5 sm:p-7">
            {/* Giant Tactile Voice Bar */}
            <div className="mb-4 flex flex-wrap items-center gap-3">
              {isListening ? (
                <>
                  <button
                    type="button"
                    onClick={stopDictation}
                    className="kid-btn kid-btn-recording flex min-h-[72px] flex-1 items-center justify-center gap-3.5 rounded-2xl px-6 text-xl font-bold sm:text-2xl"
                  >
                    <span className="sound-wave" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                      <span />
                    </span>
                    <span>Listening… Tap When Done!</span>
                    <StopCircleIcon size={24} />
                  </button>
                  <button
                    type="button"
                    onClick={cancelDictation}
                    className="kid-btn kid-btn-neutral min-h-[72px] min-w-14 rounded-2xl px-5 text-base font-bold"
                  >
                    Cancel
                  </button>
                </>
              ) : speechSupported ? (
                hasText ? (
                  <>
                    <button
                      type="button"
                      onClick={() => startDictation('append')}
                      className="kid-btn kid-btn-speak flex min-h-[68px] flex-1 items-center justify-center gap-3 rounded-2xl px-6 text-xl font-bold sm:min-w-[230px]"
                    >
                      <MicIcon size={24} />
                      <span>Add More Words</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => startDictation('replace')}
                      className="kid-btn kid-btn-speak-soft flex min-h-[68px] items-center justify-center gap-2.5 rounded-2xl px-5 text-lg font-bold"
                    >
                      <SparklePlusIcon size={20} />
                      <span>New Sentence</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => startDictation('replace')}
                    className="kid-btn kid-btn-speak flex min-h-[76px] w-full items-center justify-center gap-3.5 rounded-2xl px-6 text-2xl font-bold"
                  >
                    <MicIcon size={28} />
                    <span>Tap to Speak!</span>
                  </button>
                )
              ) : (
                <div
                  className="flex w-full items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium"
                  style={{
                    backgroundColor: 'var(--surface-subtle)',
                    border: '2px solid var(--border)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <MicIcon size={18} />
                  <span>
                    Mic button isn&apos;t available here — type below, or use {osDictationPhrase()}.
                  </span>
                </div>
              )}
            </div>

            {/* Live listening guidance / interim transcript */}
            {isListening && (
              <div
                role="status"
                aria-live="polite"
                className="mb-4 flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-base font-medium"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent)',
                  color: 'var(--accent-soft-text)',
                }}
              >
                <span
                  className="inline-block h-3 w-3 shrink-0 animate-pulse rounded-full"
                  style={{ backgroundColor: 'var(--recording)' }}
                  aria-hidden="true"
                />
                {interimText ? (
                  <span className="kid-font text-lg">
                    I hear: <strong>{interimText}</strong>
                  </span>
                ) : (
                  <span className="kid-font">
                    Go ahead and say your sentence, then tap <strong>Done</strong>!
                  </span>
                )}
              </div>
            )}

            {/* Speech error or gentle notice banner (never blocks typing or printing) */}
            {speechBanner && (
              <div
                role={speechBanner.kind === 'error' ? 'alert' : 'status'}
                className="mb-4 flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-sm"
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
                  className="ui-btn ui-btn-secondary min-h-10 shrink-0 rounded-xl px-3 text-xs font-semibold"
                >
                  OK
                </button>
              </div>
            )}

            {/* Big Friendly Sentence Box */}
            <label htmlFor="sheet-text" className="sr-only">
              Your sentence
            </label>
            <textarea
              ref={textareaRef}
              id="sheet-text"
              rows={3}
              value={sheet.text}
              onChange={(e) => updateText(e.target.value)}
              placeholder="Tap Speak above, or type your words here!"
              autoCorrect="off"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="kid-input w-full resize-y rounded-2xl p-4 text-2xl leading-relaxed sm:p-5 sm:text-3xl"
            />

            {/* iPad: OS dictation is a first-class input path */}
            {isIpad && (
              <p className="kid-font mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
                Tip: tap the box, then tap the <strong>microphone key</strong> on the iPad keyboard
                to talk!
              </p>
            )}

            {/* Kid Action Strip: Read to Me, Hold to Peek, Undo, Clear */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                {ttsSupported && (
                  <button
                    type="button"
                    onClick={handleReadAll}
                    disabled={!hasText}
                    className={`kid-btn flex min-h-13 min-w-13 items-center gap-2 rounded-2xl px-5 text-base font-bold disabled:opacity-40 ${
                      isSpeakingAll ? 'kid-btn-recording' : 'kid-btn-listen'
                    }`}
                  >
                    {isSpeakingAll ? <StopCircleIcon size={20} /> : <SpeakerIcon size={20} />}
                    <span>{isSpeakingAll ? 'Stop Reading' : 'Read to Me'}</span>
                  </button>
                )}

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
                    className={`kid-btn flex min-h-13 items-center gap-2 rounded-2xl px-4 text-base font-bold select-none ${
                      peekActive ? 'kid-btn-listen' : 'kid-btn-soft'
                    }`}
                    style={{
                      WebkitTouchCallout: 'none',
                      WebkitUserSelect: 'none',
                    }}
                  >
                    <EyeIcon size={19} />
                    <span>Hold to Peek</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {undoSnapshot !== null && (
                  <button
                    type="button"
                    onClick={handleUndo}
                    className="kid-btn kid-btn-soft flex min-h-12 items-center gap-1.5 rounded-2xl px-4 text-sm font-bold"
                  >
                    <UndoIcon size={17} />
                    <span>{undoSnapshot.label}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleClear}
                  disabled={!sheet.text || isListening}
                  className="kid-btn kid-btn-neutral flex min-h-12 items-center gap-1.5 rounded-2xl px-4 text-sm font-bold disabled:opacity-40"
                >
                  <TrashIcon size={17} />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {/* Bouncy Tap-a-Word Read-Back Strip */}
            {ttsSupported && wordTokens.some((t) => t.speakable) && (
              <div
                className="mt-5 flex flex-wrap items-center gap-2 pt-4"
                style={{ borderTop: '2px dashed var(--border)' }}
                aria-label="Tap any word to hear it"
              >
                <span
                  className="kid-font mr-1 inline-flex items-center gap-1.5 text-sm font-bold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <SpeakerIcon size={16} />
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
                      className="kid-word-chip min-h-12 min-w-12 rounded-2xl px-3.5 py-1.5 text-xl font-bold"
                    >
                      {token.text}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Warnings banner (e.g. long word split across lines) */}
          {layout.warnings.length > 0 && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border-2 px-4 py-3.5 text-sm shadow-xs"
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

          {/* Live Paginated Paper Preview (or Calibration Preview if opened by Parent) */}
          <section className="flex flex-col gap-7" aria-label="Your handwriting sheet">
            {showCalibrationPreview ? (
              <div className="flex flex-col items-center gap-3">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <div
                    className="rounded-full px-3.5 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--surface)',
                      color: 'var(--text-muted)',
                      border: '2px solid var(--border)',
                    }}
                  >
                    Parent Calibration Preview · 100% Scale Check
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCalibrationPreview(false)}
                    className="kid-btn kid-btn-soft min-h-10 rounded-full px-4 text-xs font-bold"
                  >
                    Back to My Sheet
                  </button>
                </div>
                <div
                  className="w-full max-w-3xl overflow-hidden rounded-xl"
                  style={{ boxShadow: 'var(--paper-shadow)' }}
                >
                  <CalibrationSvg settings={sheet.settings} className="preview-svg" />
                </div>
              </div>
            ) : (
              layout.pages.map((page) => (
                <div key={page.pageIndex} className="flex flex-col items-center gap-3">
                  <div
                    className="kid-font tabular-nums rounded-full px-4 py-1 text-sm font-bold"
                    style={{
                      backgroundColor: 'var(--surface)',
                      color: 'var(--text-muted)',
                      border: '2px solid var(--border)',
                    }}
                  >
                    {layout.pages.length === 1
                      ? 'Your Sheet'
                      : `Page ${page.pageIndex + 1} of ${layout.pages.length}`}
                  </div>
                  <div
                    className="w-full max-w-3xl overflow-hidden rounded-xl"
                    style={{ boxShadow: 'var(--paper-shadow)' }}
                  >
                    {layout.wordCount === 0 ? (
                      <div
                        className="flex aspect-[8.5/11] flex-col items-center justify-center gap-5 p-8 text-center"
                        style={{ backgroundColor: '#ffffff' }}
                      >
                        <EmptyBoxesIllustration />
                        <div className="max-w-sm space-y-2">
                          <p className="kid-font text-2xl font-bold" style={{ color: 'var(--text)' }}>
                            Ready for your words!
                          </p>
                          <p
                            className="kid-font text-base leading-relaxed"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Tap <strong>Tap to Speak!</strong> above, or type a sentence to see your
                            boxes pop right up.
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
          showCalibrationPreview={showCalibrationPreview}
          onToggleCalibrationPreview={() => setShowCalibrationPreview((v) => !v)}
          onPrintCalibration={() => triggerPrint('calibration')}
          sheetStats={{
            sentences: layout.sentenceCount,
            words: layout.wordCount,
            pages: layout.pages.length,
          }}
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
