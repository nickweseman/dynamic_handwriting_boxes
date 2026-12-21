import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createSpeechController,
  type SpeechRecognitionLike,
} from '../src/lib/speech.ts';

class MockRecognition implements SpeechRecognitionLike {
  lang = '';
  interimResults = false;
  continuous = false;
  maxAlternatives = 1;
  onstart: (() => void) | null = null;
  onaudiostart: (() => void) | null = null;
  onspeechstart: (() => void) | null = null;
  onspeechend: (() => void) | null = null;
  onresult: SpeechRecognitionLike['onresult'] = null;
  onerror: SpeechRecognitionLike['onerror'] = null;
  onend: (() => void) | null = null;

  started = false;
  stopped = false;
  aborted = false;

  start() {
    this.started = true;
    this.onstart?.();
  }
  stop() {
    this.stopped = true;
    this.onend?.();
  }
  abort() {
    this.aborted = true;
    this.onend?.();
  }

  emitFinal(transcript: string) {
    this.onresult?.({
      resultIndex: 0,
      results: [{ isFinal: true, 0: { transcript, confidence: 1.0 } }],
    });
  }

  emitInterim(transcript: string) {
    this.onresult?.({
      resultIndex: 0,
      results: [{ isFinal: false, 0: { transcript } }],
    });
  }
}

describe('createSpeechController (Phase 0 Edge findings & guards)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('does NOT false-fire watchdog when user hesitates 3.5s before speaking (arms from speechend, not tap)', () => {
    const instances: MockRecognition[] = [];
    const finals: string[] = [];
    const errors: string[] = [];

    const ctrl = createSpeechController(
      {
        onFinal: (c) => finals.push(c),
        onError: (e) => errors.push(e),
      },
      {
        createRecognition: () => {
          const m = new MockRecognition();
          instances.push(m);
          return m;
        },
      },
    );

    ctrl.start();
    const rec = instances[0];
    rec.onaudiostart?.();

    // Child hesitates 3.5s before speaking (reproduces Phase 0 Edge timing)
    vi.advanceTimersByTime(3500);
    rec.onspeechstart?.();
    vi.advanceTimersByTime(600);
    rec.onspeechend?.();
    vi.advanceTimersByTime(150);
    rec.emitFinal('Many people help me write.');

    expect(errors).toEqual([]);
    expect(finals).toEqual(['Many people help me write.']);
    ctrl.destroy();
  });

  it('fires watchdog 4s after speechend if no result or error arrives, and does not auto-restart', () => {
    const instances: MockRecognition[] = [];
    const errors: string[] = [];

    const ctrl = createSpeechController(
      { onError: (e) => errors.push(e) },
      {
        createRecognition: () => {
          const m = new MockRecognition();
          instances.push(m);
          return m;
        },
      },
    );

    ctrl.start();
    const rec = instances[0];
    rec.onaudiostart?.();
    rec.onspeechstart?.();
    rec.onspeechend?.();

    vi.advanceTimersByTime(3999);
    expect(errors).toHaveLength(0);

    vi.advanceTimersByTime(1);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/did not return a result/i);

    // Must not auto-restart after watchdog failure
    vi.advanceTimersByTime(1000);
    expect(instances).toHaveLength(1);
  });

  it('triggers gentle no-speech notice 15s after audiostart without error', () => {
    const instances: MockRecognition[] = [];
    const notices: string[] = [];
    const errors: string[] = [];

    const ctrl = createSpeechController(
      {
        onNotice: (n) => notices.push(n),
        onError: (e) => errors.push(e),
      },
      {
        createRecognition: () => {
          const m = new MockRecognition();
          instances.push(m);
          return m;
        },
      },
    );

    ctrl.start();
    instances[0].onaudiostart?.();
    vi.advanceTimersByTime(15000);

    expect(errors).toEqual([]);
    expect(notices).toHaveLength(1);
    expect(notices[0]).toMatch(/didn't hear anything/i);
    vi.advanceTimersByTime(1000);
    expect(instances).toHaveLength(1);
  });

  it('emulates continuous listening in Edge by auto-restarting on end and appending final chunks', () => {
    const instances: MockRecognition[] = [];
    const finals: string[] = [];

    const ctrl = createSpeechController(
      { onFinal: (c) => finals.push(c) },
      {
        restartDelayMs: 100,
        createRecognition: () => {
          const m = new MockRecognition();
          instances.push(m);
          return m;
        },
      },
    );

    ctrl.start();
    // First burst: Edge endpoints right after committing chunk 1
    instances[0].emitFinal('Many people');
    instances[0].onend?.();

    vi.advanceTimersByTime(100);
    expect(instances).toHaveLength(2);

    // Second burst: chunk 2 committed verbatim
    instances[1].emitFinal('help me write.');
    ctrl.stop();

    expect(finals).toEqual(['Many people', 'help me write.']);
    vi.advanceTimersByTime(500);
    expect(instances).toHaveLength(2);
  });

  it('stops restarting after max consecutive empty ends (tight loop guard)', () => {
    const instances: MockRecognition[] = [];
    const notices: string[] = [];

    const ctrl = createSpeechController(
      { onNotice: (n) => notices.push(n) },
      {
        restartDelayMs: 50,
        maxConsecutiveEmptyEnds: 3,
        createRecognition: () => {
          const m = new MockRecognition();
          instances.push(m);
          return m;
        },
      },
    );

    ctrl.start();
    instances[0].onend?.();
    vi.advanceTimersByTime(50);
    instances[1].onend?.();
    vi.advanceTimersByTime(50);
    instances[2].onend?.();
    vi.advanceTimersByTime(500);

    expect(instances).toHaveLength(3);
    expect(notices).toHaveLength(1);
  });

  it('does not restart after a browser error event', () => {
    const instances: MockRecognition[] = [];
    const errors: string[] = [];

    const ctrl = createSpeechController(
      { onError: (e) => errors.push(e) },
      {
        restartDelayMs: 50,
        createRecognition: () => {
          const m = new MockRecognition();
          instances.push(m);
          return m;
        },
      },
    );

    ctrl.start();
    instances[0].onerror?.({ error: 'not-allowed' });
    instances[0].onend?.();
    vi.advanceTimersByTime(500);

    expect(errors).toHaveLength(1);
    expect(instances).toHaveLength(1);
  });

  it('forwards interim results as a bonus without breaking final commit', () => {
    const instances: MockRecognition[] = [];
    const interims: string[] = [];
    const finals: string[] = [];

    const ctrl = createSpeechController(
      {
        onInterim: (t) => interims.push(t),
        onFinal: (t) => finals.push(t),
      },
      {
        createRecognition: () => {
          const m = new MockRecognition();
          instances.push(m);
          return m;
        },
      },
    );

    ctrl.start();
    instances[0].emitInterim('Many peo');
    instances[0].emitFinal('Many people');
    ctrl.stop();

    expect(interims).toContain('Many peo');
    expect(finals).toEqual(['Many people']);
  });

  it('surfaces browser-initiated aborted errors instead of silently returning to idle', () => {
    const instances: MockRecognition[] = [];
    const errors: string[] = [];
    const states: string[] = [];

    const ctrl = createSpeechController(
      {
        onStateChange: (s) => states.push(s),
        onError: (e) => errors.push(e),
      },
      {
        createRecognition: () => {
          const m = new MockRecognition();
          instances.push(m);
          return m;
        },
      },
    );

    ctrl.start();
    instances[0].onerror?.({ error: 'aborted' });
    instances[0].onend?.();
    vi.advanceTimersByTime(500);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/aborted/i);
    expect(states[states.length - 1]).toBe('idle');
    expect(instances).toHaveLength(1);
  });

  it('suppresses aborted error when it fires during user-initiated stop', () => {
    const instances: MockRecognition[] = [];
    const errors: string[] = [];

    const ctrl = createSpeechController(
      { onError: (e) => errors.push(e) },
      {
        createRecognition: () => {
          const m = new MockRecognition();
          // Override stop so it emits aborted before onend, like some browsers do
          m.stop = () => {
            m.stopped = true;
            m.onerror?.({ error: 'aborted' });
            m.onend?.();
          };
          instances.push(m);
          return m;
        },
      },
    );

    ctrl.start();
    ctrl.stop();
    expect(errors).toEqual([]);
  });

  it('respects continuous option (false on iPad workaround)', () => {
    const instances: MockRecognition[] = [];
    const ctrl = createSpeechController(
      {},
      {
        continuous: false,
        createRecognition: () => {
          const m = new MockRecognition();
          instances.push(m);
          return m;
        },
      },
    );

    ctrl.start();
    expect(instances[0].continuous).toBe(false);
    ctrl.destroy();
  });
});
