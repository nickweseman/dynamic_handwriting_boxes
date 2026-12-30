import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  layoutDocument,
  type LayoutOptions,
  type Sheet,
  type SheetSettings,
} from './engine/index.ts';
import { CalibrationSvg } from './components/CalibrationSvg.tsx';
import { HoldToOpenButton } from './components/HoldToOpenButton.tsx';
import {
  AlertIcon,
  DiceIcon,
  EyeIcon,
  MicIcon,
  PrinterIcon,
  SparklePlusIcon,
  SpeakerIcon,
  StopCircleIcon,
  UndoIcon,
} from './components/Icons.tsx';
import { SettingsDrawer } from './components/SettingsDrawer.tsx';
import { SheetSvg } from './components/SheetSvg.tsx';
import {
  StickerIcon,
  WorldBoxesPreview,
  WorldPortrait,
  WorldSceneStrip,
  type MascotState,
} from './components/WorldArt.tsx';
import {
  createSpeechController,
  isSpeechRecognitionSupported,
  type SpeechController,
  type SpeechState,
} from './lib/speech.ts';
import { createSentenceDeck } from './lib/sillySentences.ts';
import { loadSoundEnabled, playSoundEffect, saveSoundEnabled } from './lib/sounds.ts';
import {
  awardStickerForPrint,
  loadStickers,
  resetStickers,
  saveStickers,
  WORLD_STICKERS,
  type StickerCollection,
  type StickerDef,
} from './lib/stickers.ts';
import { loadSheet, saveSheet } from './lib/storage.ts';
import {
  applyThemeToDocument,
  KID_THEMES,
  loadTheme,
  saveTheme,
  type WorldId,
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
  label: 'Undo';
}

function joinDictationChunk(existing: string, chunk: string): string {
  const trimmedExisting = existing.trimEnd();
  if (!trimmedExisting) return chunk;
  const separator = /[\s\n]$/.test(existing) ? '' : ' ';
  return `${trimmedExisting}${separator}${chunk}`;
}

export function App() {
  // Fresh load ALWAYS starts empty; settings/world/stickers/sound persist across loads.
  const [sheet, setSheet] = useState<Sheet>(() => ({ ...loadSheet(), text: '' }));
  const [world, setWorld] = useState<WorldId>(() => loadTheme());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());
  const [stickers, setStickers] = useState<StickerCollection>(() => loadStickers());
  const [justEarnedSticker, setJustEarnedSticker] = useState<StickerDef | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [peekActive, setPeekActive] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState<UndoSnapshot | null>(null);
  const [printTarget, setPrintTarget] = useState<PrintTarget>('sheet');
  const [showPaperPreview, setShowPaperPreview] = useState(false);
  const [showCalibrationPreview, setShowCalibrationPreview] = useState(false);

  // Delight & mascot transient states
  const [transientMascot, setTransientMascot] = useState<
    null | 'landed' | 'printing' | 'reacting' | 'point-print'
  >(null);
  const [celebratingPrint, setCelebratingPrint] = useState(false);
  const [printNudge, setPrintNudge] = useState(false);
  const [diceShaking, setDiceShaking] = useState(false);
  const [chipGeneration, setChipGeneration] = useState(0);
  const [scrollResetKey, setScrollResetKey] = useState(0);

  // Speech recognition state
  const speechSupported = useMemo(() => isSpeechRecognitionSupported(), []);
  const isIpad = useMemo(() => detectDictationPlatform() === 'ipad', []);
  const [speechState, setSpeechState] = useState<SpeechState>('idle');
  const [interimText, setInterimText] = useState('');
  const [speechBanner, setSpeechBanner] = useState<{
    kind: 'error' | 'notice';
    message: string;
  } | null>(null);

  // Refs
  const speechCtrlRef = useRef<SpeechController | null>(null);
  const preDictationTextRef = useRef<string>('');
  const dictationModeRef = useRef<DictationMode>('append');
  const hasCommittedChunkInSessionRef = useRef<boolean>(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const sentenceDeckRef = useRef(createSentenceDeck());
  const soundEnabledRef = useRef(soundEnabled);
  const mascotTimerRef = useRef<number | null>(null);
  const celebrateTimerRef = useRef<number | null>(null);
  const printNudgeTimerRef = useRef<number | null>(null);
  const diceTimerRef = useRef<number | null>(null);
  const stickerToastTimerRef = useRef<number | null>(null);
  const karaokeTimerRef = useRef<number | null>(null);
  const boundarySeenRef = useRef(false);

  // Read-back (TTS) state
  const ttsSupported = useMemo(() => isTtsSupported(), []);
  const [isSpeakingAll, setIsSpeakingAll] = useState(false);
  const [activeWordIdx, setActiveWordIdx] = useState<number | null>(null);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    saveSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  // Persist settings only (never pre-fill sentence on next load)
  useEffect(() => {
    saveSheet({ ...sheet, text: '' });
  }, [sheet.settings]);

  useEffect(() => {
    applyThemeToDocument(world);
    saveTheme(world);
  }, [world]);

  useEffect(() => {
    saveStickers(stickers);
  }, [stickers]);

  useEffect(() => {
    const handleAfterPrint = () => {
      setPrintTarget('sheet');
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  const flashMascot = useCallback(
    (state: 'landed' | 'printing' | 'reacting' | 'point-print', durationMs: number) => {
      if (mascotTimerRef.current !== null) {
        window.clearTimeout(mascotTimerRef.current);
      }
      setTransientMascot(state);
      mascotTimerRef.current = window.setTimeout(() => {
        setTransientMascot(null);
        mascotTimerRef.current = null;
      }, durationMs);
    },
    [],
  );

  const stopKaraokeTimer = useCallback(() => {
    if (karaokeTimerRef.current !== null) {
      window.clearInterval(karaokeTimerRef.current);
      karaokeTimerRef.current = null;
    }
  }, []);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (mascotTimerRef.current !== null) window.clearTimeout(mascotTimerRef.current);
      if (celebrateTimerRef.current !== null) window.clearTimeout(celebrateTimerRef.current);
      if (printNudgeTimerRef.current !== null) window.clearTimeout(printNudgeTimerRef.current);
      if (diceTimerRef.current !== null) window.clearTimeout(diceTimerRef.current);
      if (stickerToastTimerRef.current !== null) window.clearTimeout(stickerToastTimerRef.current);
      stopKaraokeTimer();
    };
  }, [stopKaraokeTimer]);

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
          setUndoSnapshot({ text: prev.text, label: 'Undo' });
          let nextText: string;
          if (dictationModeRef.current === 'replace' && !hasCommittedChunkInSessionRef.current) {
            nextText = chunk;
          } else {
            nextText = joinDictationChunk(prev.text, chunk);
          }
          hasCommittedChunkInSessionRef.current = true;
          return { ...prev, text: nextText };
        });
        setChipGeneration((g) => g + 1);
        setScrollResetKey((k) => k + 1);
        flashMascot('landed', 1400);
        playSoundEffect('landed', soundEnabledRef.current);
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
  }, [flashMascot]);

  // iPad AirPrint layout margins (frozen)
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
  const speakableEntries = useMemo(() => {
    let offset = 0;
    const entries: Array<{ tokenIdx: number; text: string; startChar: number; endChar: number }> = [];
    wordTokens.forEach((tok, idx) => {
      const startChar = offset;
      const endChar = offset + tok.text.length;
      offset = endChar;
      if (tok.speakable) {
        entries.push({ tokenIdx: idx, text: tok.text, startChar, endChar });
      }
    });
    return entries;
  }, [wordTokens]);

  const hasBoxesOnlyRow = sheet.settings.rowModes.includes('boxes');
  const isListening = speechState !== 'idle';
  const hasText = sheet.text.trim().length > 0;

  const mascotState: MascotState = isListening
    ? 'listening'
    : isSpeakingAll
      ? 'reading'
      : transientMascot ?? 'idle';

  const updateText = (nextText: string) => {
    setUndoSnapshot(null);
    setSheet((prev) => ({ ...prev, text: nextText }));
    setScrollResetKey((k) => k + 1);
  };

  const updateSettings = (nextSettings: SheetSettings) => {
    setSheet((prev) => ({ ...prev, settings: nextSettings }));
  };

  const handleSelectWorld = (nextWorld: WorldId) => {
    setScrollResetKey((k) => k + 1);
    if (nextWorld === world) {
      flashMascot('reacting', 900);
      playSoundEffect('world', soundEnabled);
      return;
    }
    setWorld(nextWorld);
    flashMascot('reacting', 900);
    playSoundEffect('world', soundEnabled);
  };

  const handleStickerStripTap = () => {
    flashMascot('point-print', 2400);
    setPrintNudge(true);
    if (printNudgeTimerRef.current !== null) window.clearTimeout(printNudgeTimerRef.current);
    printNudgeTimerRef.current = window.setTimeout(() => {
      setPrintNudge(false);
      printNudgeTimerRef.current = null;
    }, 2200);
    playSoundEffect('world', soundEnabled);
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
    stopKaraokeTimer();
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
    if (hasCommittedChunkInSessionRef.current) {
      setSheet((prev) => ({ ...prev, text: preDictationTextRef.current }));
      hasCommittedChunkInSessionRef.current = false;
    }
  };

  const handleRollDice = () => {
    if (isListening) return;
    stopSpeaking();
    stopKaraokeTimer();
    setIsSpeakingAll(false);
    setActiveWordIdx(null);
    setSpeechBanner(null);

    const sentence = sentenceDeckRef.current.next();
    if (!sentence) return;

    if (sheet.text.trim()) {
      setUndoSnapshot({ text: sheet.text, label: 'Undo' });
    }
    setSheet((prev) => ({ ...prev, text: sentence }));
    setChipGeneration((g) => g + 1);
    setScrollResetKey((k) => k + 1);
    setDiceShaking(true);
    if (diceTimerRef.current !== null) window.clearTimeout(diceTimerRef.current);
    diceTimerRef.current = window.setTimeout(() => {
      setDiceShaking(false);
      diceTimerRef.current = null;
    }, 480);

    flashMascot('landed', 1400);
    playSoundEffect('dice', soundEnabled);
  };

  /**
   * "New Sentence" is the single clear path: clears to empty with Undo available.
   * Never surprise-starts listening!
   */
  const handleNewSentence = () => {
    if (!sheet.text.trim() || isListening) return;
    stopSpeaking();
    stopKaraokeTimer();
    setIsSpeakingAll(false);
    setActiveWordIdx(null);
    setUndoSnapshot({ text: sheet.text, label: 'Undo' });
    setSheet((prev) => ({ ...prev, text: '' }));
    setScrollResetKey((k) => k + 1);
  };

  const handleUndo = () => {
    if (!undoSnapshot) return;
    setSheet((prev) => ({ ...prev, text: undoSnapshot.text }));
    setUndoSnapshot(null);
    setChipGeneration((g) => g + 1);
    setScrollResetKey((k) => k + 1);
  };

  const handleReadAll = () => {
    if (!ttsSupported) return;
    if (isSpeakingAll) {
      stopSpeaking();
      stopKaraokeTimer();
      setIsSpeakingAll(false);
      setActiveWordIdx(null);
      return;
    }
    if (!sheet.text.trim()) return;

    stopKaraokeTimer();
    boundarySeenRef.current = false;

    const entries = speakableEntries;
    let step = 0;

    const startFallbackTicker = () => {
      if (entries.length === 0) return;
      setActiveWordIdx(entries[0].tokenIdx);
      step = 0;
      // Approximate natural speech cadence (~360ms/word) when browser omits onboundary
      karaokeTimerRef.current = window.setInterval(() => {
        if (boundarySeenRef.current) return;
        step += 1;
        if (step < entries.length) {
          setActiveWordIdx(entries[step].tokenIdx);
        } else {
          stopKaraokeTimer();
        }
      }, 360);
    };

    const trimmedOffset = sheet.text.length - sheet.text.trimStart().length;

    speakText(sheet.text, {
      onStart: () => {
        setIsSpeakingAll(true);
        startFallbackTicker();
      },
      onBoundary: (charIndex) => {
        const adjusted = charIndex + trimmedOffset;
        const match = entries.find(
          (e) => adjusted >= e.startChar && adjusted <= e.endChar,
        );
        if (match) {
          boundarySeenRef.current = true;
          stopKaraokeTimer();
          setActiveWordIdx(match.tokenIdx);
        }
      },
      onEnd: () => {
        stopKaraokeTimer();
        setIsSpeakingAll(false);
        setActiveWordIdx(null);
      },
      onError: (msg) => {
        stopKaraokeTimer();
        setIsSpeakingAll(false);
        setActiveWordIdx(null);
        setSpeechBanner({ kind: 'notice', message: msg });
      },
    });
  };

  const handleSpeakWord = (word: string, tokenIdx: number) => {
    if (!ttsSupported || !word.trim()) return;
    stopKaraokeTimer();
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
    stopKaraokeTimer();
    setIsSpeakingAll(false);
    setActiveWordIdx(null);

    if (target === 'sheet' && sheet.text.trim()) {
      // Full world celebration + sticker award on print invocation
      flashMascot('printing', 2400);
      setCelebratingPrint(true);
      if (celebrateTimerRef.current !== null) window.clearTimeout(celebrateTimerRef.current);
      celebrateTimerRef.current = window.setTimeout(() => {
        setCelebratingPrint(false);
        celebrateTimerRef.current = null;
      }, 2400);

      const award = awardStickerForPrint(stickers, world, sheet.text);
      if (award.collection !== stickers) {
        setStickers(award.collection);
      }
      if (award.awarded) {
        setJustEarnedSticker(award.awarded);
        playSoundEffect('sticker', soundEnabled);
        if (stickerToastTimerRef.current !== null) {
          window.clearTimeout(stickerToastTimerRef.current);
        }
        stickerToastTimerRef.current = window.setTimeout(() => {
          setJustEarnedSticker(null);
          stickerToastTimerRef.current = null;
        }, 4200);
      } else {
        playSoundEffect('print', soundEnabled);
      }
    }

    if (isIpad) {
      flushSync(() => setPrintTarget(target));
      window.print();
      return;
    }
    setPrintTarget(target);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  };

  const handleResetStickers = () => {
    setStickers(resetStickers());
    setJustEarnedSticker(null);
  };

  const activePageSizeCss =
    printTarget === 'calibration'
      ? '8.5in 11in'
      : sheet.settings.orientation === 'landscape'
        ? '11in 8.5in'
        : '8.5in 11in';

  const activeWorldDef = KID_THEMES.find((w) => w.id === world) ?? KID_THEMES[0];
  const currentWorldStickers = WORLD_STICKERS[world];
  const totalStickerCount = Object.values(WORLD_STICKERS).reduce((sum, list) => sum + list.length, 0);

  return (
    <>
      <style>{`@media print { @page { size: ${activePageSizeCss}; margin: 0; } }`}</style>

      {/* Kid World Studio Screen UI (never prints) */}
      <div className="no-print min-h-[100dvh] pb-[74px] safe-top">
        {/* Header: Current World Mascot + Name, 4 Big World Picture Cards, Hold-to-Open Parents */}
        <header className="ui-header sticky top-0 z-30">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 py-1.5 safe-x lg:flex-nowrap">
            {/* Current World Title + Mascot */}
            <div className="flex min-w-0 items-center gap-2">
              <WorldPortrait world={world} size={42} />
              <h1
                data-world-header="true"
                className="kid-font truncate text-xl font-bold tracking-tight sm:text-2xl"
              >
                {activeWorldDef.label}
              </h1>
            </div>

            {/* Hold-to-Open Parents on right in portrait, far right in desktop */}
            <div className="lg:order-3">
              <HoldToOpenButton onUnlock={() => setSettingsOpen(true)} />
            </div>

            {/* 4-World Picture Cards (>=64px tall, icons >=40px, obvious selected state) */}
            <div
              className="grid w-full grid-cols-4 gap-2 lg:order-2 lg:w-auto lg:flex lg:items-center"
              role="radiogroup"
              aria-label="Choose a world"
            >
              {KID_THEMES.map((w) => {
                const active = world === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-world-option={w.id}
                    data-active={active}
                    onClick={() => handleSelectWorld(w.id)}
                    className="world-card-btn kid-font flex min-h-[66px] items-center justify-center gap-2 rounded-2xl px-2.5 py-1.5 text-left text-xs font-bold sm:px-3 sm:text-sm"
                  >
                    <span className={active ? 'world-card-mascot-wave shrink-0' : 'shrink-0'}>
                      <WorldPortrait world={w.id} size={44} />
                    </span>
                    <span className="leading-tight">{w.label}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold shadow-xs"
                        style={{
                          backgroundColor: 'var(--accent)',
                          color: 'var(--accent-text)',
                        }}
                      >
                        ★
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        <main className="mx-auto flex max-w-6xl flex-col gap-2 py-2 safe-x">
          {/* Scenic World Strip with Mascot, Word Stars, and Print Celebration */}
          <WorldSceneStrip
            world={world}
            mascotState={mascotState}
            wordCount={layout.wordCount}
            celebrating={celebratingPrint}
          />

          {/* Above-the-Fold 2-Column Studio (Landscape >=1024px: Controls Left, Decorated Boxes Right; Portrait: Stacked) */}
          <div className="grid grid-cols-1 items-start gap-2.5 lg:grid-cols-[minmax(350px,415px)_1fr]">
            {/* LEFT COLUMN: Picture-first 1-2-3 Studio Card (no resize handle, enlarged step labels) */}
            <section className="kid-card flex flex-col gap-2 rounded-3xl p-3 lg:p-3.5">
              {/* STEP 1: Say it (Sentence input + Big Silly sentence Dice) */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="step-badge" aria-hidden="true">1</span>
                  <MicIcon size={20} style={{ color: 'var(--accent)' }} />
                  <span
                    data-step-label="1"
                    className="kid-font text-lg font-bold"
                    style={{ color: 'var(--text)' }}
                  >
                    Say it
                  </span>
                </div>

                {/* Textarea (no resize handle) + Silly sentence Dice (>=56px tall, prominent icon) */}
                <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
                  <div className="flex-1">
                    <label htmlFor="sheet-text" className="sr-only">
                      Your sentence
                    </label>
                    <textarea
                      ref={textareaRef}
                      id="sheet-text"
                      rows={2}
                      value={sheet.text}
                      onChange={(e) => updateText(e.target.value)}
                      placeholder="Tap Speak below, roll the dice, or type here!"
                      autoCorrect="off"
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      className="kid-input w-full resize-none rounded-2xl px-2.5 py-2 text-lg leading-snug sm:text-xl"
                    />
                  </div>

                  <button
                    type="button"
                    data-action="dice"
                    onClick={handleRollDice}
                    disabled={isListening}
                    aria-label="Silly sentence"
                    title="Roll a silly sentence"
                    className={`kid-btn kid-btn-dice flex min-h-[58px] items-center justify-center gap-2 rounded-2xl px-4 text-base font-bold disabled:opacity-45 sm:min-w-[170px] lg:w-full ${
                      diceShaking ? 'dice-shaking' : ''
                    }`}
                  >
                    <DiceIcon size={28} className="shrink-0" />
                    <span>Silly sentence</span>
                  </button>
                </div>

                {isIpad && (
                  <p className="kid-font text-xs" style={{ color: 'var(--text-muted)' }}>
                    Tip: tap the box, then tap the <strong>microphone key</strong> on the iPad keyboard.
                  </p>
                )}

                {/* Live listening banner */}
                {isListening && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex items-center gap-2.5 rounded-2xl border-2 px-3 py-2 text-sm font-medium"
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
                      <span className="kid-font">
                        I hear: <strong>{interimText}</strong>
                      </span>
                    ) : (
                      <span className="kid-font">Listening… say your words, then tap Stop!</span>
                    )}
                  </div>
                )}

                {/* Speech error or gentle notice banner */}
                {speechBanner && (
                  <div
                    role={speechBanner.kind === 'error' ? 'alert' : 'status'}
                    className="flex items-center justify-between gap-2.5 rounded-2xl border-2 px-3 py-2 text-xs"
                    style={{
                      backgroundColor:
                        speechBanner.kind === 'error' ? 'var(--warning-bg)' : 'var(--surface-subtle)',
                      borderColor:
                        speechBanner.kind === 'error' ? 'var(--warning-border)' : 'var(--border)',
                      color:
                        speechBanner.kind === 'error' ? 'var(--warning-text)' : 'var(--text)',
                    }}
                  >
                    <div className="flex items-start gap-2">
                      <AlertIcon size={16} className="mt-0.5 shrink-0" />
                      <span>{speechBanner.message}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSpeechBanner(null)}
                      className="ui-btn ui-btn-secondary min-h-11 min-w-11 shrink-0 rounded-xl px-2.5 text-xs font-semibold"
                    >
                      OK
                    </button>
                  </div>
                )}
              </div>

              {/* STEP 2: Hear it (Tap-a-Word Chips + optional Hold to Peek) */}
              <div
                className="flex flex-col gap-1.5 pt-2"
                style={{ borderTop: '2px dashed var(--border)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="step-badge" aria-hidden="true">2</span>
                    <SpeakerIcon size={20} style={{ color: 'var(--accent)' }} />
                    <span
                      data-step-label="2"
                      className="kid-font text-lg font-bold"
                      style={{ color: 'var(--text)' }}
                    >
                      Hear it
                    </span>
                  </div>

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
                      className={`kid-btn flex min-h-11 items-center gap-1.5 rounded-2xl px-3 text-xs font-bold select-none ${
                        peekActive ? 'kid-btn-read' : 'kid-btn-soft'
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
                </div>

                {/* Staggered Tap-a-Word Chips (speaker icon on every chip) */}
                {ttsSupported && speakableEntries.length > 0 ? (
                  <div
                    className="flex flex-wrap items-center gap-1.5 pt-0.5"
                    aria-label="Tap any word to hear it"
                  >
                    {speakableEntries.map((entry, chipOrder) => {
                      const active = activeWordIdx === entry.tokenIdx;
                      return (
                        <button
                          key={`${chipGeneration}-${entry.tokenIdx}-${entry.text}`}
                          type="button"
                          data-word-chip="true"
                          data-active={active}
                          onClick={() => handleSpeakWord(entry.text, entry.tokenIdx)}
                          style={{ animationDelay: `${Math.min(chipOrder * 80, 960)}ms` }}
                          className="kid-word-chip kid-chip-enter inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-2xl px-3 py-1 text-base font-bold sm:text-lg"
                        >
                          <SpeakerIcon size={14} className="shrink-0 opacity-75" />
                          <span>{entry.text}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="kid-font text-sm" style={{ color: 'var(--text-muted)' }}>
                    Tap any word chip or <strong>Read to Me</strong> below to hear it.
                  </p>
                )}
              </div>

              {/* STEP 3: Print it (enlarged step label, points to sticky Print My Boxes bar) */}
              <div
                className="flex items-center justify-between gap-2 pt-2"
                style={{ borderTop: '2px dashed var(--border)' }}
              >
                <div className="flex items-center gap-2">
                  <span className="step-badge" aria-hidden="true">3</span>
                  <PrinterIcon size={20} style={{ color: 'var(--accent)' }} />
                  <span
                    data-step-label="3"
                    className="kid-font text-lg font-bold"
                    style={{ color: 'var(--text)' }}
                  >
                    Print it
                  </span>
                </div>
                <span className="kid-font text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
                  {hasText ? 'Ready! Tap Print My Boxes ↓' : 'Speak or roll a sentence first'}
                </span>
              </div>
            </section>

            {/* RIGHT COLUMN: Above-the-Fold Decorated Letter Boxes + Collectible Sticker Strip */}
            <div className="flex flex-col gap-2.5">
              <WorldBoxesPreview
                world={world}
                page={layout.pages[0]}
                settings={layoutSettings}
                peekActive={peekActive}
                hasText={hasText}
                scrollResetKey={scrollResetKey}
                totalPages={layout.pages.length}
              />

              {/* Collectible Sticker Strip: labeled with printer icon, tappable to point mascot at Print */}
              <button
                type="button"
                aria-label="Print to earn stickers"
                data-sticker-strip={world}
                onClick={handleStickerStripTap}
                className="kid-card sticker-strip-btn flex min-h-14 w-full flex-wrap items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2 text-left"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-soft-text)',
                    }}
                  >
                    <PrinterIcon size={18} />
                  </span>
                  <span
                    data-sticker-label="true"
                    className="kid-font text-sm font-bold sm:text-base"
                    style={{ color: 'var(--text)' }}
                  >
                    Print to earn stickers!
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {currentWorldStickers.map((st) => {
                    const earned = stickers.earnedIds.includes(st.id);
                    return (
                      <div
                        key={st.id}
                        title={earned ? st.label : 'Print to earn this sticker!'}
                        data-sticker-id={st.id}
                        data-earned={earned}
                        className="flex flex-col items-center"
                      >
                        <StickerIcon stickerId={st.id} earned={earned} size={40} />
                      </div>
                    );
                  })}
                </div>

                {justEarnedSticker && (
                  <span
                    role="status"
                    className="kid-font rounded-full px-3 py-1 text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-soft-text)',
                    }}
                  >
                    Sticker earned: {justEarnedSticker.label}!
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Warnings banner (e.g. long word split across lines) */}
          {layout.warnings.length > 0 && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border-2 px-4 py-3 text-sm shadow-xs"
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

          {/* Optional Parent-Only Full Paper Sheet / Calibration Preview (OFF by default on kid screen) */}
          {(showCalibrationPreview || (showPaperPreview && hasText)) && (
            <section
              className="flex flex-col gap-6 pt-2"
              aria-label="Full printable sheet preview"
              data-paper-preview="true"
            >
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
                      className="kid-btn kid-btn-soft min-h-11 rounded-full px-4 text-xs font-bold"
                    >
                      Back to Sheet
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
                  <div key={page.pageIndex} className="flex flex-col items-center gap-2.5">
                    <div
                      className="kid-font tabular-nums rounded-full px-4 py-1 text-xs font-bold"
                      style={{
                        backgroundColor: 'var(--surface)',
                        color: 'var(--text-muted)',
                        border: '2px solid var(--border)',
                      }}
                    >
                      {layout.pages.length === 1
                        ? 'Paper Sheet Preview'
                        : `Paper Page ${page.pageIndex + 1} of ${layout.pages.length}`}
                    </div>
                    <div
                      className="w-full max-w-3xl overflow-hidden rounded-xl"
                      style={{ boxShadow: 'var(--paper-shadow)' }}
                    >
                      <SheetSvg
                        page={page}
                        settings={layoutSettings}
                        peekActive={peekActive}
                        className="preview-svg"
                      />
                    </div>
                  </div>
                ))
              )}
            </section>
          )}
        </main>

        {/* Sticky Bottom Action Bar: ALWAYS visible, fixed button colors, never prints */}
        <nav
          aria-label="Main actions"
          data-sticky-action-bar="true"
          className="sticky-action-bar fixed inset-x-0 bottom-0 z-40 safe-bottom"
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-1.5 py-2 safe-x lg:gap-2">
            {/* 1. Speak (fixed Orange #f97316, or Red when listening) */}
            {isListening ? (
              <div className="flex flex-[1.35] items-center gap-1.5">
                <button
                  type="button"
                  data-action="stop-listening"
                  onClick={stopDictation}
                  className="kid-btn kid-btn-recording flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl px-2.5 text-sm font-bold lg:px-4 lg:text-lg"
                >
                  <span className="sound-wave" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                  </span>
                  <span>Listening… Stop!</span>
                  <StopCircleIcon size={20} />
                </button>
                <button
                  type="button"
                  onClick={cancelDictation}
                  className="kid-btn kid-btn-new min-h-[52px] min-w-11 rounded-2xl px-3 text-sm font-bold"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-action="speak"
                onClick={() => startDictation(hasText ? 'append' : 'replace')}
                className="kid-btn kid-btn-speak flex min-h-[52px] flex-1 items-center justify-center gap-1.5 rounded-2xl px-2.5 text-sm font-bold whitespace-nowrap lg:flex-[1.15] lg:gap-2 lg:px-4 lg:text-lg"
              >
                <MicIcon size={20} className="shrink-0" />
                <span>{hasText ? 'Add Words' : 'Tap to Speak!'}</span>
              </button>
            )}

            {/* 2. Read to Me (fixed Blue #2563eb) */}
            <button
              type="button"
              data-action="read"
              onClick={handleReadAll}
              disabled={!hasText || !ttsSupported}
              className={`kid-btn flex min-h-[52px] flex-1 items-center justify-center gap-1.5 rounded-2xl px-2.5 text-sm font-bold whitespace-nowrap disabled:opacity-40 lg:gap-2 lg:px-4 lg:text-lg ${
                isSpeakingAll ? 'kid-btn-recording' : 'kid-btn-read'
              }`}
            >
              {isSpeakingAll ? (
                <StopCircleIcon size={20} className="shrink-0" />
              ) : (
                <SpeakerIcon size={20} className="shrink-0" />
              )}
              <span>{isSpeakingAll ? 'Stop' : 'Read to Me'}</span>
            </button>

            {/* 3. Print My Boxes (fixed Green #16a34a) */}
            <button
              type="button"
              data-action="print"
              onClick={() => triggerPrint('sheet')}
              disabled={!hasText}
              className={`kid-btn kid-btn-print flex min-h-[52px] flex-[1.15] items-center justify-center gap-1.5 rounded-2xl px-2.5 text-sm font-bold whitespace-nowrap disabled:opacity-40 lg:flex-[1.25] lg:gap-2 lg:px-4 lg:text-lg ${
                printNudge ? 'print-nudge-ring' : ''
              }`}
            >
              <PrinterIcon size={20} className="shrink-0" />
              <span>Print My Boxes</span>
            </button>

            {/* 4. New Sentence (fixed Pale #f1f5f9) — single clear path */}
            <button
              type="button"
              data-action="new-sentence"
              onClick={handleNewSentence}
              disabled={!hasText || isListening}
              className="kid-btn kid-btn-new flex min-h-[52px] shrink-0 items-center justify-center gap-1.5 rounded-2xl px-2.5 text-sm font-bold whitespace-nowrap disabled:opacity-40 lg:px-4 lg:text-base"
            >
              <SparklePlusIcon size={17} className="shrink-0" />
              <span>New Sentence</span>
            </button>

            {/* 5. Undo (fixed Pale #f1f5f9) */}
            <button
              type="button"
              data-action="undo"
              onClick={handleUndo}
              disabled={undoSnapshot === null}
              className="kid-btn kid-btn-new flex min-h-[52px] shrink-0 items-center justify-center gap-1.5 rounded-2xl px-2.5 text-sm font-bold whitespace-nowrap disabled:opacity-40 lg:px-4 lg:text-base"
            >
              <UndoIcon size={17} className="shrink-0" />
              <span>Undo</span>
            </button>
          </div>
        </nav>

        <SettingsDrawer
          open={settingsOpen}
          settings={sheet.settings}
          minMarginIn={isIpad ? IOS_PRINT_MARGIN_IN : undefined}
          showPaperPreview={showPaperPreview}
          onTogglePaperPreview={setShowPaperPreview}
          showCalibrationPreview={showCalibrationPreview}
          onToggleCalibrationPreview={() => setShowCalibrationPreview((v) => !v)}
          onPrintCalibration={() => triggerPrint('calibration')}
          sheetStats={{
            sentences: layout.sentenceCount,
            words: layout.wordCount,
            pages: layout.pages.length,
          }}
          soundEnabled={soundEnabled}
          onToggleSound={setSoundEnabled}
          earnedStickerCount={stickers.earnedIds.length}
          totalStickerCount={totalStickerCount}
          onResetStickers={handleResetStickers}
          onChange={updateSettings}
          onClose={() => setSettingsOpen(false)}
        />
      </div>

      {/* Exact inch-unit Print Output (FROZEN: hidden on screen, sole content when printing) */}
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
