import { detectDictationPlatform, isStandaloneDisplay, osDictationPhrase } from './platform.ts';

/**
 * Web Speech API recognition wrapper behind a small internal interface.
 *
 * Implements Phase 0 Edge findings (Windows 11, Edge 159, Dec 19, 2026):
 * - Interim results are a bonus, not an assumption (Edge returns 0 interim).
 * - Edge endpoints aggressively (~0.5-1s after speechstart) even with
 *   continuous=true; emulate continuous listening by auto-restarting on `end`
 *   while listening mode is active, with strict restart guards (no restart on
 *   error, user stop/cancel, or tight no-speech loop).
 * - Watchdog arms from `speechend` (~4s with no result/error = failure), NEVER
 *   from the mic tap; plus a ~15s no-speech timeout from `audiostart`.
 * - Never autocorrects or rewrites recognized words.
 */

export type SpeechState = 'idle' | 'listening' | 'stopping';

export interface SpeechCallbacks {
  onStateChange?: (state: SpeechState) => void;
  onInterim?: (text: string) => void;
  onFinal?: (chunk: string) => void;
  onNotice?: (message: string) => void;
  onError?: (message: string) => void;
}

export interface SpeechController {
  readonly supported: boolean;
  start(): void;
  stop(): void;
  cancel(): void;
  destroy(): void;
}

/** Minimal structural type for browser SpeechRecognition so tests can mock it cleanly. */
export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onaudiostart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export interface SpeechRecognitionResultEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string; confidence?: number };
  }>;
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

export interface SpeechOptions {
  lang?: string;
  /** Post-speechend watchdog duration in ms (default 4000). */
  postSpeechWatchdogMs?: number;
  /** Silence timeout from audiostart in ms (default 15000). */
  noSpeechTimeoutMs?: number;
  /** Delay before auto-restarting after Edge endpointing in ms (default 120). */
  restartDelayMs?: number;
  /** Max consecutive empty `end` events before stopping the restart loop (default 3). */
  maxConsecutiveEmptyEnds?: number;
  /** Whether to set `rec.continuous` (default `true`, except `false` on iPad where WebKit often aborts continuous mode). */
  continuous?: boolean;
  /** Optional factory for dependency injection in tests. */
  createRecognition?: () => SpeechRecognitionLike | null;
}

interface SpeechWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

export function getBrowserSpeechCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as SpeechWindow;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getBrowserSpeechCtor() !== null;
}

function formatSpeechError(code: string): string {
  const isIpadStandalone = detectDictationPlatform() === 'ipad' && isStandaloneDisplay();
  switch (code) {
    case 'not-allowed':
      return `Microphone permission was blocked (${code}). Allow the mic for this site in your browser settings, or type below / use ${osDictationPhrase()}.`;
    case 'service-not-allowed':
      if (isIpadStandalone) {
        return `In-app speech isn't available in iPad Home Screen apps (${code}). Tap the text box and use the microphone key on the iPad keyboard, or open this site in Safari.`;
      }
      return `Microphone permission was blocked (${code}). Allow the mic for this site in your browser settings, or type below / use ${osDictationPhrase()}.`;
    case 'aborted':
      if (isIpadStandalone) {
        return `Speech recognition was stopped by the browser (aborted). In iPad Home Screen apps, Apple sometimes blocks in-app speech — tap the text box and use the microphone key on the iPad keyboard, or open this site in Safari.`;
      }
      return `Speech recognition was stopped by the browser (aborted). Try tapping Speak again, or type below / use ${osDictationPhrase()}.`;
    case 'audio-capture':
      return 'No microphone was found. Check your mic or type below.';
    case 'network':
      return 'Speech service could not be reached. Check your connection or type below.';
    case 'no-speech':
      return "Didn't hear anything — tap the mic to try again, or type below.";
    default:
      return `Speech recognition stopped (${code}). You can tap the mic to try again, or type below.`;
  }
}

export function createSpeechController(
  callbacks: SpeechCallbacks,
  options: SpeechOptions = {},
): SpeechController {
  const lang = options.lang ?? 'en-US';
  const postSpeechWatchdogMs = options.postSpeechWatchdogMs ?? 4000;
  const noSpeechTimeoutMs = options.noSpeechTimeoutMs ?? 15000;
  const restartDelayMs = options.restartDelayMs ?? 120;
  const maxConsecutiveEmptyEnds = options.maxConsecutiveEmptyEnds ?? 3;
  const continuous = options.continuous ?? detectDictationPlatform() !== 'ipad';

  const factory =
    options.createRecognition ??
    (() => {
      const Ctor = getBrowserSpeechCtor();
      return Ctor ? new Ctor() : null;
    });

  const supported =
    options.createRecognition !== undefined ? true : isSpeechRecognitionSupported();

  let state: SpeechState = 'idle';
  let wantListening = false;
  let cancelled = false;
  let activeRecognition: SpeechRecognitionLike | null = null;
  let postSpeechTimer: ReturnType<typeof setTimeout> | null = null;
  let noSpeechTimer: ReturnType<typeof setTimeout> | null = null;
  let restartTimer: ReturnType<typeof setTimeout> | null = null;

  // Per-instance tracking for restart guards
  let gotResultInInstance = false;
  let gotErrorInInstance = false;
  let consecutiveEmptyEnds = 0;

  function setState(next: SpeechState) {
    if (state === next) return;
    state = next;
    callbacks.onStateChange?.(next);
  }

  function clearAllTimers() {
    if (postSpeechTimer !== null) {
      clearTimeout(postSpeechTimer);
      postSpeechTimer = null;
    }
    if (noSpeechTimer !== null) {
      clearTimeout(noSpeechTimer);
      noSpeechTimer = null;
    }
    if (restartTimer !== null) {
      clearTimeout(restartTimer);
      restartTimer = null;
    }
  }

  function clearPostSpeechTimer() {
    if (postSpeechTimer !== null) {
      clearTimeout(postSpeechTimer);
      postSpeechTimer = null;
    }
  }

  function clearNoSpeechTimer() {
    if (noSpeechTimer !== null) {
      clearTimeout(noSpeechTimer);
      noSpeechTimer = null;
    }
  }

  function armNoSpeechTimer() {
    clearNoSpeechTimer();
    noSpeechTimer = setTimeout(() => {
      if (!wantListening || cancelled) return;
      wantListening = false;
      clearAllTimers();
      callbacks.onInterim?.('');
      callbacks.onNotice?.("Didn't hear anything — tap the mic to try again, or type below.");
      setState('stopping');
      try {
        activeRecognition?.stop();
      } catch {
        setState('idle');
      }
    }, noSpeechTimeoutMs);
  }

  function armPostSpeechWatchdog() {
    clearPostSpeechTimer();
    postSpeechTimer = setTimeout(() => {
      if (!wantListening || cancelled) return;
      if (gotResultInInstance || gotErrorInInstance) return;
      gotErrorInInstance = true;
      wantListening = false;
      clearAllTimers();
      callbacks.onInterim?.('');
      callbacks.onError?.(
        `Speech recognition did not return a result. You can type, paste, or use ${osDictationPhrase()} below.`,
      );
      setState('stopping');
      try {
        activeRecognition?.stop();
      } catch {
        setState('idle');
      }
    }, postSpeechWatchdogMs);
  }

  function startInstance() {
    if (!wantListening || cancelled) return;

    const rec = factory();
    if (!rec) {
      wantListening = false;
      setState('idle');
      callbacks.onError?.('Speech recognition is not available in this browser. Type or paste below.');
      return;
    }

    activeRecognition = rec;
    gotResultInInstance = false;
    gotErrorInInstance = false;

    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = continuous;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      if (activeRecognition !== rec || cancelled) return;
      setState('listening');
    };

    rec.onaudiostart = () => {
      if (activeRecognition !== rec || cancelled) return;
      // Generous silence timeout armed from audiostart (never from click)
      armNoSpeechTimer();
    };

    rec.onspeechstart = () => {
      if (activeRecognition !== rec || cancelled) return;
      clearNoSpeechTimer();
    };

    rec.onspeechend = () => {
      if (activeRecognition !== rec || cancelled) return;
      // Arm post-speech watchdog ONLY from speechend (Phase 0 Edge finding)
      if (!gotResultInInstance && !gotErrorInInstance) {
        armPostSpeechWatchdog();
      }
    };

    rec.onresult = (event) => {
      if (activeRecognition !== rec || cancelled) return;
      gotResultInInstance = true;
      consecutiveEmptyEnds = 0;
      clearPostSpeechTimer();
      clearNoSpeechTimer();

      let interim = '';
      let finalChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const transcript = res[0]?.transcript ?? '';
        if (res.isFinal) {
          finalChunk += transcript;
        } else {
          interim += transcript;
        }
      }

      callbacks.onInterim?.(interim);
      const trimmedFinal = finalChunk.trim();
      if (trimmedFinal) {
        callbacks.onFinal?.(trimmedFinal);
      }

      // Re-arm silence timer while still listening for another sentence
      if (wantListening) {
        armNoSpeechTimer();
      }
    };

    rec.onerror = (event) => {
      if (activeRecognition !== rec || cancelled) return;
      gotErrorInInstance = true;
      clearAllTimers();
      callbacks.onInterim?.('');

      if (event.error === 'aborted' && (cancelled || !wantListening)) {
        // User-initiated cancel/stop
        wantListening = false;
        return;
      }

      wantListening = false;
      if (event.error === 'no-speech') {
        callbacks.onNotice?.(formatSpeechError('no-speech'));
      } else {
        callbacks.onError?.(formatSpeechError(event.error));
      }
    };

    rec.onend = () => {
      if (activeRecognition !== rec) return;
      activeRecognition = null;
      clearPostSpeechTimer();
      clearNoSpeechTimer();
      callbacks.onInterim?.('');

      if (cancelled || !wantListening || gotErrorInInstance) {
        wantListening = false;
        setState('idle');
        return;
      }

      // Guard against tight empty-end loops (e.g. broken mic or instant endpointing with no speech)
      if (!gotResultInInstance) {
        consecutiveEmptyEnds += 1;
        if (consecutiveEmptyEnds >= maxConsecutiveEmptyEnds) {
          wantListening = false;
          setState('idle');
          callbacks.onNotice?.("Didn't hear anything — tap the mic to try again, or type below.");
          return;
        }
      } else {
        consecutiveEmptyEnds = 0;
      }

      // Emulate continuous listening in Edge by restarting cleanly while listening mode is on
      restartTimer = setTimeout(() => {
        restartTimer = null;
        if (wantListening && !cancelled) {
          startInstance();
        }
      }, restartDelayMs);
    };

    try {
      rec.start();
    } catch {
      gotErrorInInstance = true;
      wantListening = false;
      activeRecognition = null;
      clearAllTimers();
      setState('idle');
      callbacks.onError?.('Could not start the microphone. Try again or type below.');
    }
  }

  return {
    get supported() {
      return supported;
    },
    start() {
      if (state !== 'idle') return;
      cancelled = false;
      wantListening = true;
      consecutiveEmptyEnds = 0;
      setState('listening');
      startInstance();
    },
    stop() {
      if (state === 'idle') return;
      wantListening = false;
      clearAllTimers();
      callbacks.onInterim?.('');
      setState('stopping');
      if (activeRecognition) {
        try {
          activeRecognition.stop();
        } catch {
          activeRecognition = null;
          setState('idle');
        }
      } else {
        setState('idle');
      }
    },
    cancel() {
      cancelled = true;
      wantListening = false;
      clearAllTimers();
      callbacks.onInterim?.('');
      if (activeRecognition) {
        const rec = activeRecognition;
        activeRecognition = null;
        try {
          rec.abort();
        } catch {
          // ignore
        }
      }
      setState('idle');
    },
    destroy() {
      this.cancel();
    },
  };
}
