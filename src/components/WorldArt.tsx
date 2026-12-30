import { useEffect, useRef } from 'react';
import type { PageLayout, SheetSettings } from '../engine/index.ts';
import type { CropRectIn } from '../lib/printArea.ts';
import type { WorldId } from '../lib/themes.ts';
import { SheetSvg } from './SheetSvg.tsx';

export type MascotState =
  | 'idle'
  | 'listening'
  | 'landed'
  | 'reading'
  | 'printing'
  | 'reacting'
  | 'point-print';

/**
 * Compute a tight screen-preview crop around the actual box rows on a page.
 * Screen preview only — never used for printing.
 */
export function computePreviewCrop(page: PageLayout): CropRectIn {
  const padX = Math.min(page.marginIn, 0.22);
  const x = Math.max(0, page.marginIn - padX);
  const width = Math.max(1, page.widthIn - x * 2);

  const firstTop = page.header
    ? page.header.topYIn
    : (page.blocks[0]?.topYIn ?? page.marginIn);
  const lastBottom =
    page.blocks.length > 0
      ? page.blocks[page.blocks.length - 1].bottomYIn
      : page.marginIn + 2.0;

  const y = Math.max(0, firstTop - 0.16);
  const bottom = Math.min(page.heightIn, lastBottom + 0.24);
  const height = Math.max(1.8, bottom - y);

  return { x, y, width, height };
}

/** Compact original mascot portrait for the World Picker (no external images, no IP). */
export function WorldPortrait({ world, size = 32 }: { world: WorldId; size?: number }) {
  switch (world) {
    case 'dino':
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <circle cx="20" cy="20" r="19" fill="#dcfce7" stroke="#15803d" strokeWidth="2" />
          {/* Baby triceratops frill */}
          <path
            d="M8 18 C7 10, 14 6, 20 7 C26 6, 33 10, 32 18 L28 24 L12 24 Z"
            fill="#16a34a"
            stroke="#14532d"
            strokeWidth="1.5"
          />
          {/* Frill bumps */}
          <circle cx="11" cy="11" r="2.2" fill="#4ade80" />
          <circle cx="20" cy="8.5" r="2.2" fill="#4ade80" />
          <circle cx="29" cy="11" r="2.2" fill="#4ade80" />
          {/* Head */}
          <ellipse cx="20" cy="23" rx="10" ry="8.5" fill="#22c55e" stroke="#14532d" strokeWidth="1.5" />
          {/* 3 cute horns */}
          <path d="M13 18 L10 13 L15 16 Z" fill="#fef3c7" stroke="#14532d" strokeWidth="1.1" />
          <path d="M27 18 L30 13 L25 16 Z" fill="#fef3c7" stroke="#14532d" strokeWidth="1.1" />
          <path d="M20 22 L18.5 18.5 L21.5 18.5 Z" fill="#fef3c7" stroke="#14532d" strokeWidth="1" />
          {/* Eyes & smile */}
          <circle cx="16" cy="22" r="2" fill="#14532d" />
          <circle cx="24" cy="22" r="2" fill="#14532d" />
          <circle cx="16.6" cy="21.4" r="0.7" fill="#ffffff" />
          <circle cx="24.6" cy="21.4" r="0.7" fill="#ffffff" />
          <path d="M16.5 26.5 Q20 29.2 23.5 26.5" stroke="#14532d" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'space':
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <circle cx="20" cy="20" r="19" fill="#e0e7ff" stroke="#4f46e5" strokeWidth="2" />
          {/* Antenna */}
          <line x1="20" y1="7" x2="20" y2="12" stroke="#312e81" strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="6.5" r="2.5" fill="#22d3ee" stroke="#312e81" strokeWidth="1.3" />
          {/* Round robot head */}
          <circle cx="20" cy="22.5" r="11" fill="#f8fafc" stroke="#312e81" strokeWidth="1.8" />
          {/* Visor */}
          <rect x="12" y="17.5" width="16" height="8" rx="4" fill="#1e1b4b" />
          <circle cx="16.5" cy="21.5" r="2" fill="#38bdf8" />
          <circle cx="23.5" cy="21.5" r="2" fill="#38bdf8" />
          <path d="M17 28 Q20 30.2 23 28" stroke="#4f46e5" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'ocean':
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <circle cx="20" cy="20" r="19" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
          {/* Octopus head */}
          <circle cx="20" cy="18" r="9.5" fill="#f472b6" stroke="#831843" strokeWidth="1.5" />
          {/* Curly tentacles */}
          <path
            d="M11 25 C9 29, 12 32, 14 29 M16 26 C15 31, 18 33, 19 29 M24 26 C25 31, 22 33, 21 29 M29 25 C31 29, 28 32, 26 29"
            stroke="#ec4899"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="16.5" cy="18" r="2.1" fill="#ffffff" />
          <circle cx="23.5" cy="18" r="2.1" fill="#ffffff" />
          <circle cx="16.8" cy="18.2" r="1.2" fill="#1e293b" />
          <circle cx="23.8" cy="18.2" r="1.2" fill="#1e293b" />
          <path d="M17 22.2 Q20 24.5 23 22.2" stroke="#831843" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'builder':
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <circle cx="20" cy="20" r="19" fill="#fef9c3" stroke="#ca8a04" strokeWidth="2" />
          {/* Top studs */}
          <rect x="13" y="8" width="5" height="4" rx="1" fill="#facc15" stroke="#854d0e" strokeWidth="1.4" />
          <rect x="22" y="8" width="5" height="4" rx="1" fill="#facc15" stroke="#854d0e" strokeWidth="1.4" />
          {/* Block head */}
          <rect x="10" y="12" width="20" height="19" rx="3.5" fill="#fbbf24" stroke="#854d0e" strokeWidth="1.7" />
          {/* Eyes & grin */}
          <rect x="14.5" y="17.5" width="3.2" height="3.8" rx="1" fill="#1e293b" />
          <rect x="22.3" y="17.5" width="3.2" height="3.8" rx="1" fill="#1e293b" />
          <path d="M15.5 25.5 Q20 28.5 24.5 25.5" stroke="#854d0e" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
}

/**
 * Expressive full mascot for each world with distinct poses for:
 * idle (pointing toward the mic), listening (perked up, leaning in),
 * landed (cheering), reading (talking), printing (celebrating), reacting (world-switch wave/spin).
 */
export function WorldMascot({
  world,
  state,
}: {
  world: WorldId;
  state: MascotState;
}) {
  const animClass =
    state === 'printing'
      ? world === 'ocean'
        ? 'mascot-spin'
        : 'mascot-hop'
      : state === 'reacting'
        ? world === 'ocean'
          ? 'mascot-spin'
          : 'mascot-wave'
        : state === 'point-print'
          ? 'mascot-point-print'
          : state === 'landed'
            ? 'mascot-hop'
            : state === 'listening'
              ? 'mascot-listen'
              : state === 'reading'
                ? 'mascot-talk'
                : 'mascot-idle';

  const isHappy = state === 'landed' || state === 'printing' || state === 'reacting';
  const isListening = state === 'listening';
  const isReading = state === 'reading';
  const isIdle = state === 'idle';
  const isPointPrint = state === 'point-print';

  return (
    <div
      className={`mascot-wrap ${animClass}`}
      data-mascot-world={world}
      data-mascot-state={state}
    >
      {world === 'dino' && (
        <svg width="82" height="72" viewBox="0 0 110 98" fill="none" aria-hidden="true">
          {/* Shadow */}
          <ellipse cx="52" cy="91" rx="28" ry="5" fill="rgba(20,83,45,0.18)" />
          {/* Tail */}
          <path d="M24 72 Q10 66 13 56 Q20 62 30 62 Z" fill="#16a34a" stroke="#14532d" strokeWidth="2.2" />
          {/* Body */}
          <ellipse cx="48" cy="68" rx="22" ry="18" fill="#22c55e" stroke="#14532d" strokeWidth="2.2" />
          {/* Belly spot */}
          <ellipse cx="52" cy="72" rx="12" ry="10" fill="#bbf7d0" />
          {/* Legs */}
          <rect x="33" y="79" width="11" height="11" rx="4" fill="#16a34a" stroke="#14532d" strokeWidth="2" />
          <rect x="54" y="79" width="11" height="11" rx="4" fill="#16a34a" stroke="#14532d" strokeWidth="2" />
          {/* Pointing / cheering / listening arm */}
          {isIdle || isPointPrint ? (
            /* Pointing down toward the action bar (mic or print) */
            <g>
              <path d="M32 64 L13 78" stroke="#16a34a" strokeWidth="9" strokeLinecap="round" />
              <path d="M32 64 L13 78" stroke="#14532d" strokeWidth="2" strokeLinecap="round" />
              <circle cx="11" cy="79" r="4.5" fill={isPointPrint ? '#16a34a' : '#4ade80'} stroke="#14532d" strokeWidth="1.8" />
              {isPointPrint && (
                <path d="M68 62 L88 80 M82 80 L89 81 L88 74" stroke="#16a34a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              )}
            </g>
          ) : isHappy ? (
            <g>
              <path d="M30 60 L15 44" stroke="#16a34a" strokeWidth="8.5" strokeLinecap="round" />
              <path d="M68 60 L84 44" stroke="#16a34a" strokeWidth="8.5" strokeLinecap="round" />
            </g>
          ) : (
            <path d="M66 64 L78 68" stroke="#16a34a" strokeWidth="8" strokeLinecap="round" />
          )}
          {/* Frill (perked higher when listening) */}
          <g transform={isListening ? 'translate(3,-4) rotate(5 58 34)' : undefined}>
            <path
              d="M36 36 C32 18, 45 9, 58 11 C71 9, 85 18, 82 36 L74 47 L42 47 Z"
              fill="#16a34a"
              stroke="#14532d"
              strokeWidth="2.2"
            />
            <circle cx="42" cy="21" r="4" fill="#86efac" />
            <circle cx="58" cy="15" r="4" fill="#86efac" />
            <circle cx="74" cy="21" r="4" fill="#86efac" />
            {/* Head */}
            <ellipse cx="58" cy="43" rx="20" ry="16" fill="#4ade80" stroke="#14532d" strokeWidth="2.2" />
            {/* 3 Horns */}
            <path d="M44 33 L37 22 L49 29 Z" fill="#fef3c7" stroke="#14532d" strokeWidth="1.8" />
            <path d="M72 33 L79 22 L67 29 Z" fill="#fef3c7" stroke="#14532d" strokeWidth="1.8" />
            <path d="M58 41 L55 34 L61 34 Z" fill="#fef3c7" stroke="#14532d" strokeWidth="1.6" />
            {/* Eyes */}
            <circle cx="50" cy="41" r="3.8" fill="#14532d" />
            <circle cx="66" cy="41" r="3.8" fill="#14532d" />
            <circle cx="51.2" cy="39.8" r="1.4" fill="#ffffff" />
            <circle cx="67.2" cy="39.8" r="1.4" fill="#ffffff" />
            {/* Listening ear/sound arcs */}
            {isListening && (
              <g stroke="#f97316" strokeWidth="2.2" strokeLinecap="round">
                <path d="M85 26 Q92 32 85 38" />
                <path d="M91 22 Q100 32 91 42" />
              </g>
            )}
            {/* Mouth */}
            {isReading ? (
              <ellipse cx="58" cy="51" rx="6" ry="4.5" fill="#14532d" className="mascot-mouth-talk" />
            ) : isHappy ? (
              <path d="M49 48 Q58 58 67 48 Z" fill="#14532d" />
            ) : (
              <path d="M51 50 Q58 55 65 50" stroke="#14532d" strokeWidth="2.4" strokeLinecap="round" />
            )}
          </g>
        </svg>
      )}

      {world === 'space' && (
        <svg width="82" height="72" viewBox="0 0 110 98" fill="none" aria-hidden="true">
          <ellipse cx="55" cy="91" rx="24" ry="4.5" fill="rgba(49,46,129,0.2)" />
          {/* Hover glow */}
          <ellipse cx="55" cy="83" rx="14" ry="4" fill="#38bdf8" opacity="0.65" />
          {/* Antennae (perk up & glow when listening or reading) */}
          <g transform={isListening ? 'translate(0,-4)' : undefined}>
            <line x1="45" y1="15" x2="48" y2="27" stroke="#312e81" strokeWidth="3" strokeLinecap="round" />
            <line x1="65" y1="15" x2="62" y2="27" stroke="#312e81" strokeWidth="3" strokeLinecap="round" />
            <circle
              cx="45"
              cy="13"
              r="4.5"
              fill={isListening || isReading ? '#facc15' : '#22d3ee'}
              stroke="#312e81"
              strokeWidth="2"
            />
            <circle
              cx="65"
              cy="13"
              r="4.5"
              fill={isListening || isReading ? '#facc15' : '#22d3ee'}
              stroke="#312e81"
              strokeWidth="2"
            />
          </g>
          {/* Round robot body */}
          <circle cx="55" cy="54" r="27" fill="#f8fafc" stroke="#312e81" strokeWidth="2.6" />
          {/* Belly panel */}
          <rect x="43" y="64" width="24" height="10" rx="4" fill="#e0e7ff" stroke="#4f46e5" strokeWidth="1.6" />
          <circle cx="49" cy="69" r="2" fill="#22d3ee" />
          <circle cx="55" cy="69" r="2" fill="#f97316" />
          <circle cx="61" cy="69" r="2" fill="#22c55e" />
          {/* Arms */}
          {isIdle || isPointPrint ? (
            <g>
              <path d="M29 56 L11 72" stroke="#6366f1" strokeWidth="7" strokeLinecap="round" />
              <circle cx="10" cy="73" r="4.5" fill={isPointPrint ? '#16a34a' : '#22d3ee'} stroke="#312e81" strokeWidth="1.8" />
              <path d="M81 56 L92 68" stroke="#6366f1" strokeWidth="7" strokeLinecap="round" />
              {isPointPrint && (
                <path d="M84 66 L96 80 M89 80 L97 81 L96 73" stroke="#22c55e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              )}
            </g>
          ) : isHappy ? (
            <g>
              <path d="M29 50 L14 34" stroke="#6366f1" strokeWidth="7" strokeLinecap="round" />
              <path d="M81 50 L96 34" stroke="#6366f1" strokeWidth="7" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              <path d="M29 54 L18 58" stroke="#6366f1" strokeWidth="7" strokeLinecap="round" />
              <path d="M81 54 L92 58" stroke="#6366f1" strokeWidth="7" strokeLinecap="round" />
            </g>
          )}
          {/* Visor */}
          <rect x="35" y="38" width="40" height="20" rx="10" fill="#1e1b4b" />
          {/* LED Eyes */}
          {isHappy ? (
            <g stroke="#38bdf8" strokeWidth="3" strokeLinecap="round">
              <path d="M43 49 Q47 43 51 49" />
              <path d="M59 49 Q63 43 67 49" />
            </g>
          ) : (
            <g>
              <circle cx="46" cy="48" r="4" fill="#38bdf8" />
              <circle cx="64" cy="48" r="4" fill="#38bdf8" />
            </g>
          )}
          {/* LED Mouth */}
          {isReading ? (
            <rect x="49" y="53" width="12" height="4" rx="2" fill="#facc15" className="mascot-mouth-talk" />
          ) : (
            <path d="M50 54 Q55 57.5 60 54" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
          )}
          {isListening && (
            <g stroke="#f97316" strokeWidth="2.2" strokeLinecap="round">
              <path d="M86 38 Q94 46 86 54" />
              <path d="M92 33 Q102 46 92 59" />
            </g>
          )}
        </svg>
      )}

      {world === 'ocean' && (
        <svg width="82" height="72" viewBox="0 0 110 98" fill="none" aria-hidden="true">
          <ellipse cx="55" cy="91" rx="26" ry="4.5" fill="rgba(2,132,199,0.18)" />
          {/* Tentacles */}
          {isIdle || isPointPrint ? (
            <g stroke="#ec4899" strokeWidth="7.5" strokeLinecap="round" fill="none">
              {/* Pointing tentacle toward action bar */}
              <path d="M35 62 Q20 68 11 77" />
              <path d="M44 67 Q40 82 32 82" />
              <path d="M55 68 Q55 83 62 84" />
              <path d="M66 67 Q74 82 82 80" />
              <path d="M75 62 Q88 70 94 78" />
              {isPointPrint && (
                <path d="M84 66 L96 80 M89 80 L97 81 L96 73" stroke="#16a34a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              )}
            </g>
          ) : isListening || isHappy ? (
            <g stroke="#ec4899" strokeWidth="7.5" strokeLinecap="round" fill="none">
              <path d="M34 56 Q16 48 14 36" />
              <path d="M42 66 Q32 80 24 76" />
              <path d="M55 68 Q55 84 62 84" />
              <path d="M68 66 Q78 80 86 76" />
              <path d="M76 56 Q94 48 96 36" />
            </g>
          ) : (
            <g stroke="#ec4899" strokeWidth="7.5" strokeLinecap="round" fill="none">
              <path d="M34 62 Q20 70 18 62" />
              <path d="M44 67 Q38 82 30 80" />
              <path d="M55 68 Q55 83 62 84" />
              <path d="M66 67 Q72 82 80 80" />
              <path d="M76 62 Q90 70 92 62" />
            </g>
          )}
          {/* Octopus dome head */}
          <circle cx="55" cy="44" r="24" fill="#f472b6" stroke="#831843" strokeWidth="2.4" />
          {/* Head spots */}
          <circle cx="43" cy="30" r="3.5" fill="#fbcfe8" opacity="0.7" />
          <circle cx="67" cy="29" r="2.8" fill="#fbcfe8" opacity="0.7" />
          {/* Big eyes */}
          <circle cx="46" cy="44" r="5.5" fill="#ffffff" stroke="#831843" strokeWidth="1.6" />
          <circle cx="64" cy="44" r="5.5" fill="#ffffff" stroke="#831843" strokeWidth="1.6" />
          <circle cx="47" cy="44.5" r="2.8" fill="#1e293b" />
          <circle cx="65" cy="44.5" r="2.8" fill="#1e293b" />
          <circle cx="48" cy="43.5" r="1" fill="#ffffff" />
          <circle cx="66" cy="43.5" r="1" fill="#ffffff" />
          {/* Mouth */}
          {isReading ? (
            <circle cx="55" cy="56" r="4.5" fill="#831843" className="mascot-mouth-talk" />
          ) : isHappy ? (
            <path d="M47 53 Q55 62 63 53 Z" fill="#831843" />
          ) : (
            <path d="M49 55 Q55 60 61 55" stroke="#831843" strokeWidth="2.4" strokeLinecap="round" />
          )}
          {isListening && (
            <g stroke="#f97316" strokeWidth="2.2" strokeLinecap="round">
              <path d="M84 32 Q91 40 84 48" />
              <path d="M90 27 Q99 40 90 53" />
            </g>
          )}
        </svg>
      )}

      {world === 'builder' && (
        <svg width="82" height="72" viewBox="0 0 110 98" fill="none" aria-hidden="true">
          <ellipse cx="55" cy="91" rx="26" ry="4.5" fill="rgba(133,77,14,0.18)" />
          {/* Top studs (perk up on listening) */}
          <g transform={isListening ? 'translate(0,-3)' : undefined}>
            <rect x="40" y="13" width="11" height="7" rx="2" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2" />
            <rect x="59" y="13" width="11" height="7" rx="2" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="2" />
          </g>
          {/* Blocky head */}
          <rect x="33" y="20" width="44" height="34" rx="5" fill="#facc15" stroke="#854d0e" strokeWidth="2.4" />
          {/* Eyes */}
          <rect x="42" y="30" width="6.5" height="7.5" rx="2" fill="#1e293b" />
          <rect x="61.5" y="30" width="6.5" height="7.5" rx="2" fill="#1e293b" />
          <rect x="44" y="31.5" width="2" height="2" rx="0.5" fill="#ffffff" />
          <rect x="63.5" y="31.5" width="2" height="2" rx="0.5" fill="#ffffff" />
          {/* Mouth */}
          {isReading ? (
            <rect x="49" y="42" width="12" height="6" rx="2" fill="#854d0e" className="mascot-mouth-talk" />
          ) : isHappy ? (
            <path d="M45 42 Q55 51 65 42 Z" fill="#854d0e" />
          ) : (
            <path d="M46 44 Q55 49 64 44" stroke="#854d0e" strokeWidth="2.5" strokeLinecap="round" />
          )}
          {/* Blocky torso */}
          <rect x="36" y="54" width="38" height="24" rx="4" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2.4" />
          <rect x="46" y="60" width="18" height="10" rx="2" fill="#fde047" stroke="#854d0e" strokeWidth="1.6" />
          {/* Legs */}
          <rect x="39" y="78" width="12" height="11" rx="2.5" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2" />
          <rect x="59" y="78" width="12" height="11" rx="2.5" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2" />
          {/* Arms */}
          {isIdle || isPointPrint ? (
            <g>
              <path d="M35 61 L13 75" stroke="#22c55e" strokeWidth="9" strokeLinecap="round" />
              <rect x="7" y="71" width="9" height="9" rx="2" fill="#facc15" stroke="#854d0e" strokeWidth="1.8" />
              <path d="M75 61 L90 73" stroke="#22c55e" strokeWidth="9" strokeLinecap="round" />
              {isPointPrint && (
                <path d="M84 66 L96 80 M89 80 L97 81 L96 73" stroke="#16a34a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              )}
            </g>
          ) : isHappy ? (
            <g>
              <path d="M35 58 L16 41" stroke="#22c55e" strokeWidth="9" strokeLinecap="round" />
              <path d="M75 58 L94 41" stroke="#22c55e" strokeWidth="9" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              <path d="M35 61 L22 65" stroke="#22c55e" strokeWidth="9" strokeLinecap="round" />
              <path d="M75 61 L88 65" stroke="#22c55e" strokeWidth="9" strokeLinecap="round" />
            </g>
          )}
          {isListening && (
            <g stroke="#f97316" strokeWidth="2.2" strokeLinecap="round">
              <path d="M84 28 Q91 36 84 44" />
              <path d="M90 23 Q99 36 90 49" />
            </g>
          )}
        </svg>
      )}
    </div>
  );
}

/** 24 original inline SVG stickers (6 per world). */
export function StickerIcon({
  stickerId,
  earned,
  size = 38,
}: {
  stickerId: string;
  earned: boolean;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={earned ? 'sticker-earned' : 'sticker-unearned'}
    >
      {/* Collectible medallion base */}
      <circle
        cx="19"
        cy="21"
        r="16"
        fill={earned ? '#ffffff' : 'var(--accent-soft)'}
        stroke={earned ? 'var(--accent)' : 'var(--border-strong)'}
        strokeWidth={earned ? '2.4' : '2'}
        strokeDasharray={earned ? undefined : '4 2.5'}
      />
      {/* Artwork group: full vibrant color when earned, soft silhouette when unearned */}
      <g
        transform="translate(1, 3)"
        style={{
          opacity: earned ? 1 : 0.42,
          filter: earned ? 'none' : 'grayscale(0.75)',
        }}
      >
      {stickerId === 'dino-egg' && (
        <g>
          <path d="M18 7 C12 7, 10 15, 10 21 C10 26, 13.5 29, 18 29 C22.5 29, 26 26, 26 21 C26 15, 24 7, 18 7 Z" fill="#fef3c7" stroke="#b45309" strokeWidth="1.6" />
          <circle cx="15" cy="17" r="2" fill="#16a34a" />
          <circle cx="21" cy="21" r="2.2" fill="#ea580c" />
          <circle cx="17" cy="24" r="1.5" fill="#16a34a" />
        </g>
      )}
      {stickerId === 'dino-footprint' && (
        <g fill="#15803d">
          <ellipse cx="18" cy="22" rx="5.5" ry="5" />
          <ellipse cx="11.5" cy="14" rx="2.3" ry="3.8" transform="rotate(-18 11.5 14)" />
          <ellipse cx="18" cy="11.5" rx="2.3" ry="4" />
          <ellipse cx="24.5" cy="14" rx="2.3" ry="3.8" transform="rotate(18 24.5 14)" />
        </g>
      )}
      {stickerId === 'dino-volcano' && (
        <g>
          <path d="M7 27 L14 13 L22 13 L29 27 Z" fill="#78350f" />
          <path d="M14 13 Q18 17 22 13 L20 18 L16 17 Z" fill="#f97316" />
          <circle cx="16" cy="9" r="2.2" fill="#fde047" />
          <circle cx="20.5" cy="8.5" r="1.8" fill="#fb923c" />
        </g>
      )}
      {stickerId === 'dino-fern' && (
        <g stroke="#15803d" strokeWidth="2" strokeLinecap="round">
          <path d="M11 27 Q16 17 25 9" />
          <path d="M14 23 L10 19 M17 19 L12 15 M20 15 L16 11 M16 21 L22 22 M19 17 L25 18" />
        </g>
      )}
      {stickerId === 'dino-amber' && (
        <g>
          <polygon points="18,7 26,15 23,27 13,27 10,15" fill="#f59e0b" stroke="#92400e" strokeWidth="1.6" />
          <polygon points="18,10 22,15 18,22 14,15" fill="#fde68a" opacity="0.7" />
        </g>
      )}
      {stickerId === 'dino-fossil' && (
        <path
          d="M18 18 m0 -8 a8 8 0 1 1 -8 8 a5.5 5.5 0 1 1 5.5 5.5 a3 3 0 1 1 3 -3"
          stroke="#92400e"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}
      {stickerId === 'space-rocket' && (
        <g>
          <path d="M18 7 C23 11, 24 18, 22 24 L14 24 C12 18, 13 11, 18 7 Z" fill="#ef4444" stroke="#312e81" strokeWidth="1.5" />
          <circle cx="18" cy="16" r="2.8" fill="#38bdf8" stroke="#312e81" strokeWidth="1.3" />
          <path d="M15 24 L18 29 L21 24 Z" fill="#facc15" />
        </g>
      )}
      {stickerId === 'space-planet' && (
        <g>
          <circle cx="18" cy="18" r="6.5" fill="#6366f1" />
          <ellipse cx="18" cy="18" rx="12" ry="3.5" transform="rotate(-22 18 18)" stroke="#22d3ee" strokeWidth="2.2" />
        </g>
      )}
      {stickerId === 'space-star' && (
        <polygon
          points="18,7 21,14 28.5,14.8 22.8,19.8 24.5,27.5 18,23.5 11.5,27.5 13.2,19.8 7.5,14.8 15,14"
          fill="#facc15"
          stroke="#b45309"
          strokeWidth="1.5"
        />
      )}
      {stickerId === 'space-moon' && (
        <path
          d="M22 9 A9.5 9.5 0 1 0 26 24 A7.5 7.5 0 1 1 22 9 Z"
          fill="#fde047"
          stroke="#a16207"
          strokeWidth="1.5"
        />
      )}
      {stickerId === 'space-satellite' && (
        <g stroke="#312e81" strokeWidth="1.5">
          <rect x="14.5" y="14.5" width="7" height="7" rx="1.5" fill="#94a3b8" />
          <rect x="6.5" y="15" width="6.5" height="6" rx="1" fill="#38bdf8" />
          <rect x="23" y="15" width="6.5" height="6" rx="1" fill="#38bdf8" />
          <line x1="18" y1="10" x2="18" y2="14.5" />
        </g>
      )}
      {stickerId === 'space-helmet' && (
        <g>
          <circle cx="18" cy="19" r="9" fill="#e2e8f0" stroke="#312e81" strokeWidth="1.6" />
          <rect x="12" y="14" width="12" height="8" rx="4" fill="#38bdf8" stroke="#1e3a8a" strokeWidth="1.3" />
        </g>
      )}
      {stickerId === 'ocean-star' && (
        <polygon
          points="18,8 21,14.5 28,15.5 23,20.2 24.2,27 18,23.5 11.8,27 13,20.2 8,15.5 15,14.5"
          fill="#fb7185"
          stroke="#9f1239"
          strokeWidth="1.5"
        />
      )}
      {stickerId === 'ocean-shell' && (
        <g>
          <path d="M9 23 C9 13, 27 13, 27 23 L23 26 L13 26 Z" fill="#fbcfe8" stroke="#be185d" strokeWidth="1.5" />
          <circle cx="18" cy="21" r="2.6" fill="#ffffff" stroke="#be185d" strokeWidth="1.2" />
        </g>
      )}
      {stickerId === 'ocean-treasure' && (
        <g>
          <rect x="9" y="15" width="18" height="12" rx="2" fill="#b45309" stroke="#78350f" strokeWidth="1.5" />
          <path d="M9 17 L27 17" stroke="#facc15" strokeWidth="2.5" />
          <rect x="16" y="15.5" width="4" height="4.5" rx="1" fill="#fde047" />
        </g>
      )}
      {stickerId === 'ocean-coral' && (
        <path
          d="M18 28 L18 12 M18 22 L11 16 M18 19 L25 14 M14 19 L12 12 M22 17 L25 11"
          stroke="#f43f5e"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      {stickerId === 'ocean-sub' && (
        <g>
          <ellipse cx="18" cy="21" rx="10" ry="6" fill="#facc15" stroke="#854d0e" strokeWidth="1.5" />
          <path d="M18 15 L18 10 L22 10" stroke="#854d0e" strokeWidth="2" strokeLinecap="round" />
          <circle cx="15" cy="21" r="2.2" fill="#38bdf8" />
          <circle cx="21" cy="21" r="2.2" fill="#38bdf8" />
        </g>
      )}
      {stickerId === 'ocean-whale' && (
        <g>
          <path d="M8 21 C8 14, 22 13, 25 19 L29 16 L28 22 L24 23 C20 26, 8 26, 8 21 Z" fill="#0284c7" stroke="#0c4a6e" strokeWidth="1.4" />
          <circle cx="13.5" cy="19.5" r="1.4" fill="#ffffff" />
        </g>
      )}
      {stickerId === 'builder-brick' && (
        <g>
          <rect x="11" y="12" width="5" height="3.5" rx="1" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.3" />
          <rect x="20" y="12" width="5" height="3.5" rx="1" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.3" />
          <rect x="8.5" y="15.5" width="19" height="10" rx="2" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.5" />
        </g>
      )}
      {stickerId === 'builder-tower' && (
        <g stroke="#1e293b" strokeWidth="1.3">
          <rect x="10" y="22" width="16" height="5.5" rx="1" fill="#2563eb" />
          <rect x="11.5" y="16" width="13" height="5.5" rx="1" fill="#22c55e" />
          <rect x="13" y="10" width="10" height="5.5" rx="1" fill="#facc15" />
        </g>
      )}
      {stickerId === 'builder-gear' && (
        <g>
          <circle cx="18" cy="18" r="8" fill="#f59e0b" stroke="#92400e" strokeWidth="2" strokeDasharray="3.5 2.5" />
          <circle cx="18" cy="18" r="3.5" fill="#ffffff" stroke="#92400e" strokeWidth="1.5" />
        </g>
      )}
      {stickerId === 'builder-flag' && (
        <g>
          <line x1="12" y1="9" x2="12" y2="28" stroke="#475569" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="13,10 26,14 13,18.5" fill="#ef4444" />
        </g>
      )}
      {stickerId === 'builder-wheel' && (
        <g>
          <circle cx="18" cy="18" r="9" fill="#334155" />
          <circle cx="18" cy="18" r="4.5" fill="#facc15" />
          <circle cx="18" cy="18" r="1.8" fill="#334155" />
        </g>
      )}
      {stickerId === 'builder-crown' && (
        <polygon
          points="9,25 10,13 15,18 18,11 21,18 26,13 27,25"
          fill="#facc15"
          stroke="#a16207"
          strokeWidth="1.6"
        />
      )}
      </g>
      {/* Unearned collectible badge: sparkle + '?' so kids see it's unlockable, not broken */}
      {!earned && (
        <g data-sticker-badge="mystery">
          <circle cx="31" cy="10" r="7.5" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.6" />
          <text
            x="31"
            y="13.5"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="800"
            fill="#854d0e"
            fontFamily="var(--font-kid), sans-serif"
          >
            ?
          </text>
          {/* Tiny 4-point sparkle */}
          <path
            d="M8 7 L9.2 9.8 L12 11 L9.2 12.2 L8 15 L6.8 12.2 L4 11 L6.8 9.8 Z"
            fill="#facc15"
            stroke="#ca8a04"
            strokeWidth="0.7"
          />
        </g>
      )}
    </svg>
  );
}

/**
 * Full-width scenic World Strip showing:
 * - world backdrop (jungle/volcano, starfield/planet, waves/coral, blocky hills)
 * - expressive mascot in its live state
 * - purely celebratory word stars (one per word in current sentence, no numbers/scores)
 * - world-specific celebration overlay when printing
 */
export function WorldSceneStrip({
  world,
  mascotState,
  wordCount,
  celebrating,
}: {
  world: WorldId;
  mascotState: MascotState;
  wordCount: number;
  celebrating: boolean;
}) {
  // Cap visible stars neatly so a paragraph never breaks layout (still purely celebratory, no counts/scores)
  const starCount = Math.min(wordCount, 18);

  return (
    <div
      className="world-scene relative overflow-hidden rounded-3xl border-2 px-4 py-2.5 sm:px-5"
      data-world={world}
      style={{
        borderColor: 'var(--border-strong)',
        boxShadow: 'var(--card-shadow)',
      }}
    >
      {/* Layered scenic SVG backdrop per world (screen-only) */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 960 120"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {world === 'dino' && (
          <g>
            <rect width="960" height="120" fill="url(#dinoSky)" />
            <defs>
              <linearGradient id="dinoSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#dcfce7" />
                <stop offset="100%" stopColor="#fef9c3" />
              </linearGradient>
            </defs>
            {/* Distant volcano */}
            <path d="M720 120 L785 28 L825 28 L890 120 Z" fill="#a16207" opacity="0.32" />
            <path d="M785 28 Q805 40 825 28 L818 44 L792 42 Z" fill="#f97316" opacity="0.55" />
            <circle cx="798" cy="18" r="7" fill="#ffffff" opacity="0.7" />
            <circle cx="814" cy="13" r="9" fill="#ffffff" opacity="0.6" />
            {/* Rolling jungle hills */}
            <path d="M0 95 Q180 55 380 92 T760 88 T960 95 L960 120 L0 120 Z" fill="#86efac" opacity="0.55" />
            <path d="M0 106 Q240 82 520 104 T960 98 L960 120 L0 120 Z" fill="#4ade80" opacity="0.48" />
            {/* Footprint trail */}
            <g fill="#15803d" opacity="0.28">
              <circle cx="240" cy="108" r="4" />
              <circle cx="290" cy="104" r="4" />
              <circle cx="340" cy="108" r="4" />
              <circle cx="390" cy="104" r="4" />
              <circle cx="440" cy="108" r="4" />
            </g>
            {/* Jungle ferns */}
            <path d="M905 120 Q915 78 948 56" stroke="#15803d" strokeWidth="4" strokeLinecap="round" opacity="0.45" />
            <path d="M925 120 Q935 88 958 74" stroke="#16a34a" strokeWidth="3.5" strokeLinecap="round" opacity="0.4" />
          </g>
        )}

        {world === 'space' && (
          <g>
            <rect width="960" height="120" fill="url(#spaceSky)" />
            <defs>
              <linearGradient id="spaceSky" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1e1b4b" />
                <stop offset="55%" stopColor="#312e81" />
                <stop offset="100%" stopColor="#1e3a8a" />
              </linearGradient>
            </defs>
            {/* Twinkling starfield */}
            <g fill="#fef08a">
              <circle cx="150" cy="24" r="2.2" opacity="0.85" />
              <circle cx="260" cy="48" r="1.8" opacity="0.7" />
              <circle cx="380" cy="20" r="2.5" opacity="0.9" />
              <circle cx="510" cy="36" r="1.8" opacity="0.75" />
              <circle cx="640" cy="18" r="2.4" opacity="0.9" />
              <circle cx="710" cy="54" r="1.6" opacity="0.7" />
              <circle cx="885" cy="25" r="2.2" opacity="0.85" />
            </g>
            {/* Ringed planet */}
            <circle cx="820" cy="52" r="24" fill="#818cf8" opacity="0.8" />
            <ellipse cx="820" cy="52" rx="44" ry="11" transform="rotate(-16 820 52)" stroke="#38bdf8" strokeWidth="4" fill="none" opacity="0.85" />
            {/* Moon horizon */}
            <path d="M0 102 Q480 78 960 104 L960 120 L0 120 Z" fill="#4338ca" opacity="0.6" />
          </g>
        )}

        {world === 'ocean' && (
          <g>
            <rect width="960" height="120" fill="url(#oceanSky)" />
            <defs>
              <linearGradient id="oceanSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#bae6fd" />
                <stop offset="100%" stopColor="#7dd3fc" />
              </linearGradient>
            </defs>
            {/* Layered ocean waves */}
            <path d="M0 78 Q120 56 240 78 T480 78 T720 78 T960 78 L960 120 L0 120 Z" fill="#38bdf8" opacity="0.45" />
            <path d="M0 95 Q110 78 220 95 T440 95 T660 95 T880 95 T960 95 L960 120 L0 120 Z" fill="#0284c7" opacity="0.32" />
            {/* Coral silhouettes */}
            <path d="M840 120 L840 72 M840 96 L822 80 M840 88 L858 76" stroke="#fb7185" strokeWidth="7" strokeLinecap="round" opacity="0.65" />
            <path d="M895 120 L895 82 M895 100 L880 88 M895 96 L910 86" stroke="#f43f5e" strokeWidth="6" strokeLinecap="round" opacity="0.55" />
            {/* Ambient bubbles */}
            <g stroke="#ffffff" strokeWidth="2" fill="rgba(255,255,255,0.28)">
              <circle cx="760" cy="40" r="8" />
              <circle cx="785" cy="24" r="5" />
              <circle cx="690" cy="60" r="6" />
              <circle cx="220" cy="34" r="6" />
            </g>
          </g>
        )}

        {world === 'builder' && (
          <g>
            <rect width="960" height="120" fill="url(#builderSky)" />
            <defs>
              <linearGradient id="builderSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e0f2fe" />
                <stop offset="100%" stopColor="#fef9c3" />
              </linearGradient>
            </defs>
            {/* Blocky clouds */}
            <g fill="#ffffff" opacity="0.88">
              <rect x="210" y="18" width="56" height="16" rx="2" />
              <rect x="224" y="10" width="28" height="10" rx="2" />
              <rect x="640" y="22" width="64" height="16" rx="2" />
              <rect x="656" y="12" width="32" height="12" rx="2" />
            </g>
            {/* Blocky stepped hills */}
            <rect x="0" y="94" width="960" height="26" fill="#86efac" />
            <rect x="740" y="64" width="140" height="56" fill="#4ade80" />
            <rect x="770" y="42" width="80" height="24" fill="#22c55e" />
            {/* Mini brick stack */}
            <rect x="850" y="88" width="44" height="16" rx="2" fill="#ef4444" opacity="0.8" />
            <rect x="860" y="72" width="34" height="16" rx="2" fill="#3b82f6" opacity="0.8" />
            <rect x="868" y="56" width="24" height="16" rx="2" fill="#facc15" opacity="0.85" />
          </g>
        )}
      </svg>

      {/* World-specific Print Celebration Overlay (respects prefers-reduced-motion via CSS) */}
      {celebrating && (
        <div
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
          data-celebration={world}
          aria-hidden="true"
        >
          {world === 'dino' && (
            <div className="celebration-leaves">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <svg
                  key={i}
                  className={`leaf-burst leaf-burst-${i}`}
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="#22c55e"
                  stroke="#14532d"
                  strokeWidth="1.5"
                >
                  <path d="M12 20A7 7 0 0 1 10 6C15 5 17 4 19 2c1 2 2 4 2 8 0 5.5-4.5 10-9 10z" />
                </svg>
              ))}
            </div>
          )}
          {world === 'space' && (
            <div className="celebration-rocket">
              <svg width="56" height="36" viewBox="0 0 56 36" fill="none">
                <path d="M14 12 L40 12 C48 12 52 18 52 18 C52 18 48 24 40 24 L14 24 Z" fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
                <circle cx="34" cy="18" r="4" fill="#38bdf8" />
                <path d="M14 14 L2 18 L14 22 Z" fill="#facc15" />
              </svg>
            </div>
          )}
          {world === 'ocean' && (
            <div className="celebration-bubbles">
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <span key={i} className={`bubble-burst bubble-burst-${i}`} />
              ))}
            </div>
          )}
          {world === 'builder' && (
            <div className="celebration-tower">
              <span className="tower-block tower-block-0" />
              <span className="tower-block tower-block-1" />
              <span className="tower-block tower-block-2" />
              <span className="tower-block tower-block-3" />
            </div>
          )}
        </div>
      )}

      {/* Foreground: Mascot + Word Stars + Point-to-Print Bubble */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <WorldMascot world={world} state={mascotState} />
          <div className="flex flex-col gap-1">
            {mascotState === 'point-print' && (
              <div
                role="status"
                data-mascot-callout="point-print"
                className="kid-font inline-flex items-center gap-1.5 rounded-2xl border-2 px-3 py-1 text-sm font-bold shadow-xs"
                style={{
                  backgroundColor: '#ffffff',
                  borderColor: 'var(--print-bg)',
                  color: 'var(--print-edge)',
                }}
              >
                <span>Tap Print My Boxes to earn a sticker!</span>
              </div>
            )}
            {starCount > 0 && (
              <div
                className="flex flex-wrap items-center gap-1"
                aria-label="Stars for your words"
                data-word-stars={wordCount}
              >
                {Array.from({ length: starCount }, (_, idx) => (
                  <svg
                    key={idx}
                    className="word-star-pop"
                    style={{ animationDelay: `${Math.min(idx * 65, 650)}ms` }}
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="#facc15"
                    stroke="#b45309"
                    strokeWidth="1.6"
                    aria-hidden="true"
                  >
                    <polygon points="12,2.5 14.9,8.4 21.4,9.3 16.7,13.9 17.8,20.4 12,17.3 6.2,20.4 7.3,13.9 2.6,9.3 9.1,8.4" />
                  </svg>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Decorated on-screen letter-box showcase (screen-only, never prints!).
 * Frames the live letter boxes in world-themed decorations and auto-fits
 * typical 5-8 word sentences with zero inner scrollbar or clipped rows.
 */
export function WorldBoxesPreview({
  world,
  page,
  settings,
  peekActive,
  hasText,
  scrollResetKey,
  totalPages = 1,
}: {
  world: WorldId;
  page: PageLayout | undefined;
  settings: SheetSettings;
  peekActive: boolean;
  hasText: boolean;
  scrollResetKey: number;
  totalPages?: number;
}) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Reset preview scroll to top on every sentence change, dice roll, world switch, and Undo.
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [scrollResetKey, world, hasText]);

  const previewCrop = page ? computePreviewCrop(page) : undefined;
  // Auto-fit typical 1-2 line sentences (5-8+ words) with zero inner scrollbar.
  // Longer multi-line paragraphs scroll smoothly inside a kid-styled scrollbar.
  const isLongSentence = Boolean(page && page.blocks.length > 2);
  const headingTextColor = world === 'space' ? '#f8fafc' : 'var(--text)';

  return (
    <div
      className={`world-boxes-frame world-boxes-frame--${world} relative overflow-hidden rounded-3xl p-3 sm:p-3.5`}
      data-world-boxes={world}
    >
      {/* Non-scrolling top header rail: My Boxes + world-specific decorative art */}
      <div className="flex items-center justify-between gap-2 px-1 pb-2">
        <div className="flex items-center gap-2">
          <span
            data-boxes-heading="true"
            className="kid-font text-base font-bold tracking-tight"
            style={{ color: headingTextColor }}
          >
            My Boxes
          </span>
          {hasText && totalPages > 1 && (
            <span
              className="kid-font rounded-full px-2.5 py-0.5 text-xs font-bold"
              style={{
                backgroundColor: 'rgba(255,255,255,0.88)',
                color: 'var(--text-muted)',
              }}
            >
              Page 1 of {totalPages}
            </span>
          )}
        </div>

        {/* World-specific decorative rail art (screen-only) */}
        {world === 'dino' && (
          <div className="pointer-events-none flex items-center gap-2" aria-hidden="true">
            <div className="flex items-center gap-1">
              {[0, 1, 2].map((i) => (
                <svg key={i} width="18" height="21" viewBox="0 0 20 24" fill="none">
                  <path d="M10 2 C5 2 3 9 3 14 C3 19 6 22 10 22 C14 22 17 19 17 14 C17 9 15 2 10 2 Z" fill="#fef3c7" stroke="#b45309" strokeWidth="1.5" />
                  <circle cx="8" cy="11" r="1.5" fill="#16a34a" />
                  <circle cx="12.5" cy="15" r="1.8" fill="#ea580c" />
                </svg>
              ))}
            </div>
            <div className="flex items-center gap-1.5 opacity-60">
              {[0, 1, 2].map((i) => (
                <svg key={i} width="15" height="15" viewBox="0 0 24 24" fill="#15803d">
                  <ellipse cx="12" cy="16" rx="4.5" ry="4" />
                  <circle cx="7" cy="9" r="2" />
                  <circle cx="12" cy="7.5" r="2" />
                  <circle cx="17" cy="9" r="2" />
                </svg>
              ))}
            </div>
          </div>
        )}

        {world === 'space' && (
          <div className="pointer-events-none flex items-center gap-2" aria-hidden="true">
            <span className="h-3 w-3 rounded-full border-2 border-indigo-300 bg-slate-200" />
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
            <span className="h-3 w-3 rounded-full border-2 border-indigo-300 bg-slate-200" />
          </div>
        )}

        {world === 'ocean' && (
          <div className="pointer-events-none flex items-center gap-1.5" aria-hidden="true">
            <span className="h-4 w-4 rounded-full border-2 border-white bg-sky-200/70" />
            <span className="h-3 w-3 rounded-full border-2 border-white bg-sky-100/80" />
            <span className="h-2.5 w-2.5 rounded-full border border-white bg-white/75" />
            <span className="h-3.5 w-3.5 rounded-full border-2 border-white bg-sky-200/70" />
          </div>
        )}

        {world === 'builder' && (
          <div className="pointer-events-none flex items-center gap-1.5" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="h-2.5 w-7 rounded-t-md border-2 border-b-0"
                style={{
                  backgroundColor: i % 3 === 0 ? '#ef4444' : i % 3 === 1 ? '#facc15' : '#3b82f6',
                  borderColor: 'rgba(15,23,42,0.22)',
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Inner framed box viewport */}
      <div
        className="overflow-hidden rounded-2xl bg-white"
        style={{
          border: '2.5px solid var(--world-frame-border)',
          boxShadow: 'inset 0 2px 6px rgba(15,23,42,0.06)',
        }}
      >
        {!hasText || !page ? (
          <div className="flex min-h-[210px] flex-col items-center justify-center gap-3 p-5 text-center">
            {/* World-themed empty box shapes (picture-first, never naming button colors) */}
            <svg width="160" height="80" viewBox="0 0 168 86" fill="none" aria-hidden="true">
              <line
                x1="10"
                y1="58"
                x2="158"
                y2="58"
                stroke="var(--border-strong)"
                strokeWidth="2"
                strokeDasharray="5 5"
              />
              <rect x="20" y="10" width="32" height="48" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2.6" />
              <rect x="52" y="31" width="32" height="27" rx="6" fill="var(--surface-subtle)" stroke="var(--accent)" strokeWidth="2.6" />
              <rect x="84" y="31" width="32" height="43" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2.6" />
              <rect x="116" y="44" width="16" height="14" rx="4" fill="var(--surface-subtle)" stroke="var(--accent)" strokeWidth="2.6" />
            </svg>
            <p className="kid-font text-lg font-bold" style={{ color: 'var(--text)' }}>
              Your letter boxes pop up right here!
            </p>
          </div>
        ) : (
          <div
            ref={scrollContainerRef}
            data-preview-scroll="true"
            className={
              isLongSentence
                ? 'preview-viewport-scroll kid-scroll overflow-y-auto px-1 pb-2'
                : 'preview-viewport-fit overflow-hidden px-1 py-1'
            }
          >
            <SheetSvg
              page={page}
              settings={settings}
              peekActive={peekActive}
              cropIn={previewCrop}
              className={isLongSentence ? 'preview-svg' : 'preview-svg-fit'}
            />
          </div>
        )}
      </div>
    </div>
  );
}
