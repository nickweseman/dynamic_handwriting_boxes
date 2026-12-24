import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function baseProps(size: number, props: SVGProps<SVGSVGElement>): SVGProps<SVGSVGElement> {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    ...props,
  };
}

/** App mark echoing the 3 letter-box shapes (tall, x-height, descender) on a dashed baseline. */
export function AppMark({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="36" height="36" rx="9" fill="var(--accent)" />
      {/* Tall box */}
      <rect x="6" y="7" width="8" height="19" rx="1" fill="var(--accent-text)" stroke="var(--accent)" strokeWidth="0.6" />
      {/* X-height box */}
      <rect x="14" y="14" width="8" height="12" rx="1" fill="var(--accent-text)" stroke="var(--accent)" strokeWidth="0.6" />
      {/* Descender box */}
      <rect x="22" y="14" width="8" height="16.5" rx="1" fill="var(--accent-text)" stroke="var(--accent)" strokeWidth="0.6" />
      {/* Subtle baseline */}
      <line
        x1="5"
        y1="26"
        x2="31"
        y2="26"
        stroke="var(--accent-soft)"
        strokeWidth="1.4"
        strokeDasharray="2.2 1.8"
      />
    </svg>
  );
}

/** Empty-state minimal letter-box diagram. */
export function EmptyBoxesIllustration() {
  return (
    <svg width="112" height="64" viewBox="0 0 112 64" fill="none" aria-hidden="true">
      <line
        x1="8"
        y1="44"
        x2="104"
        y2="44"
        stroke="var(--border-strong)"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <rect
        x="18"
        y="8"
        width="22"
        height="36"
        rx="2"
        fill="var(--surface-subtle)"
        stroke="var(--border-strong)"
        strokeWidth="2"
      />
      <rect
        x="40"
        y="24"
        width="22"
        height="20"
        rx="2"
        fill="var(--surface-subtle)"
        stroke="var(--border-strong)"
        strokeWidth="2"
      />
      <rect
        x="62"
        y="24"
        width="22"
        height="32"
        rx="2"
        fill="var(--surface-subtle)"
        stroke="var(--border-strong)"
        strokeWidth="2"
      />
      <rect
        x="84"
        y="34"
        width="10"
        height="10"
        rx="1.5"
        fill="var(--surface-subtle)"
        stroke="var(--border-strong)"
        strokeWidth="2"
      />
    </svg>
  );
}

export function MicIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <rect x="9" y="2.5" width="6" height="11" rx="3" />
      <path d="M5 10.5a7 7 0 0 0 14 0" />
      <line x1="12" y1="17.5" x2="12" y2="21.5" />
      <line x1="8.5" y1="21.5" x2="15.5" y2="21.5" />
    </svg>
  );
}

export function StopCircleIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="12" cy="12" r="9.5" />
      <rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function SpeakerIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <polygon points="11 5 6 9 2.5 9 2.5 15 6 15 11 19 11 5" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  );
}

export function PrinterIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <polyline points="6 9 6 3.5 18 3.5 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="6.5" rx="1" />
    </svg>
  );
}

export function SlidersIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <line x1="4" y1="7" x2="20" y2="7" />
      <circle cx="9" cy="7" r="2.2" fill="var(--surface)" />
      <line x1="4" y1="17" x2="20" y2="17" />
      <circle cx="15" cy="17" r="2.2" fill="var(--surface)" />
    </svg>
  );
}

export function UndoIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M3 8h11a5 5 0 0 1 0 10H9" />
      <polyline points="7 4 3 8 7 12" />
    </svg>
  );
}

export function TrashIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <polyline points="3.5 6 20.5 6" />
      <path d="M8.5 6V4a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v2" />
      <path d="M6 6l1 13.5a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5L18 6" />
    </svg>
  );
}

export function EyeIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </svg>
  );
}

export function RulerIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <rect x="3" y="7" width="18" height="10" rx="1.5" />
      <line x1="7" y1="7" x2="7" y2="11" />
      <line x1="11" y1="7" x2="11" y2="12.5" />
      <line x1="15" y1="7" x2="15" y2="11" />
    </svg>
  );
}

export function ColumnsIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <rect x="3" y="4" width="18" height="4.5" rx="1" />
      <rect x="3" y="10" width="18" height="4.5" rx="1" />
      <rect x="3" y="16" width="18" height="4.5" rx="1" />
    </svg>
  );
}

export function DotsGridIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="6.5" cy="7" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="7" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="17.5" cy="7" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="6.5" cy="12.5" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12.5" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="17.5" cy="12.5" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="6.5" cy="18" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="18" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="17.5" cy="18" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ArrowLeftIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="11 6 5 12 11 18" />
    </svg>
  );
}

export function CloseIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
  );
}

export function AlertIcon({ size = 17, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <path d="M10.3 3.8L2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0z" />
      <line x1="12" y1="9.5" x2="12" y2="13.5" />
      <circle cx="12" cy="17" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function InfoIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size, props)}>
      <circle cx="12" cy="12" r="9.5" />
      <line x1="12" y1="11" x2="12" y2="16.5" />
      <circle cx="12" cy="7.8" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}
