import { useCallback, useEffect, useRef, useState } from 'react';
import { SlidersIcon } from './Icons.tsx';

export const PARENTS_HOLD_MS = 1500;

export interface HoldToOpenButtonProps {
  onUnlock: () => void;
  holdMs?: number;
}

/**
 * Hold-to-open Parents button (1.5s hold with visible SVG progress ring).
 * Works via pointer hold OR keyboard focus + hold Enter/Space.
 * A quick tap/click does nothing.
 */
export function HoldToOpenButton({
  onUnlock,
  holdMs = PARENTS_HOLD_MS,
}: HoldToOpenButtonProps) {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const unlockedRef = useRef(false);
  const keyHeldRef = useRef(false);

  const cancelHold = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    startTimeRef.current = null;
    unlockedRef.current = false;
    keyHeldRef.current = false;
    setHolding(false);
    setProgress(0);
  }, []);

  const beginHold = useCallback(() => {
    if (startTimeRef.current !== null) return;
    unlockedRef.current = false;
    setHolding(true);
    startTimeRef.current = performance.now();

    const tick = (now: number) => {
      if (startTimeRef.current === null) return;
      const elapsed = now - startTimeRef.current;
      const ratio = Math.min(1, elapsed / holdMs);
      setProgress(ratio);
      if (ratio >= 1 && !unlockedRef.current) {
        unlockedRef.current = true;
        cancelHold();
        onUnlock();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [holdMs, onUnlock, cancelHold]);

  useEffect(() => cancelHold, [cancelHold]);

  const radius = 13;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <button
      type="button"
      data-parents-hold="true"
      data-holding={holding}
      aria-label="Parents settings (hold for 1.5 seconds to open)"
      title="Hold 1.5s to open Parents"
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        beginHold();
      }}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      onPointerLeave={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !keyHeldRef.current) {
          e.preventDefault();
          keyHeldRef.current = true;
          beginHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          cancelHold();
        }
      }}
      onBlur={cancelHold}
      onContextMenu={(e) => e.preventDefault()}
      className="ui-btn ui-btn-secondary relative flex min-h-11 min-w-11 items-center gap-2 rounded-xl px-3 text-xs font-semibold select-none"
      style={{
        WebkitTouchCallout: 'none',
        WebkitUserSelect: 'none',
      }}
    >
      <span className="relative flex h-8 w-8 items-center justify-center">
        <svg
          width="32"
          height="32"
          viewBox="0 0 32 32"
          className="absolute inset-0 -rotate-90"
          aria-hidden="true"
        >
          <circle
            cx="16"
            cy="16"
            r={radius}
            fill="none"
            stroke="var(--border)"
            strokeWidth="2.5"
          />
          <circle
            cx="16"
            cy="16"
            r={radius}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <SlidersIcon size={15} />
      </span>
      <span className="hidden sm:inline">Parents</span>
    </button>
  );
}
