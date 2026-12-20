export type CharClass =
  | 'tall'
  | 'x-height'
  | 'descender'
  | 'full'
  | 'punct-low'
  | 'punct-high'
  | 'mid'
  | 'symbol';

export type RowMode = 'trace' | 'copy' | 'boxes';

export type CaseTransform = 'as-typed' | 'lowercase' | 'sentence-case';

export type PageOrientation = 'portrait' | 'landscape';

/** Where Copy-mode model words sit relative to their boxes (Nick, Phase 3 request). */
export type ModelPosition = 'above' | 'below';

/** Trace-row letter style: hollow Andika Bold outline (default) or Dot Trail dotted letters. */
export type TraceStyle = 'outline' | 'dotted';

export interface SheetSettings {
  version: 1;
  rowModes: RowMode[];
  xHeightIn: number;
  orientation: PageOrientation;
  marginIn: number;
  borderWeightPt: number;
  wordGapMult: number;
  lineGapMult: number;
  showBaseline: boolean;
  /** Dashed x-height (middle) guide line (Nick, 2026-12-20). */
  showMidLine: boolean;
  /** Dashed top (cap/ascender) guide line (Nick, 2026-12-20). */
  showTopLine: boolean;
  showStartMarker: boolean;
  showHeader: boolean;
  headerTitle: string;
  caseTransform: CaseTransform;
  modelFontScale: number;
  modelPosition: ModelPosition;
  traceStyle: TraceStyle;
  /** Stroke-start dots on outline trace letters (off until Nick approves the start-dot chart). */
  startDotsOn: boolean;
}

export interface Sheet {
  id: string;
  createdAt: string;
  updatedAt: string;
  title: string;
  text: string;
  settings: SheetSettings;
}

export interface BoxGlyph {
  char: string;
  charClass: CharClass;
  xIn: number;
  widthIn: number;
  /** Offset from baseline (negative = above baseline) */
  topOffsetIn: number;
  /** Offset from baseline (positive = below baseline) */
  bottomOffsetIn: number;
  omitTraceGlyph: boolean;
}

export interface WordLayout {
  text: string;
  xIn: number;
  widthIn: number;
  boxes: BoxGlyph[];
  continuationAfter: boolean;
  endsSentence: boolean;
}

export interface SheetRow {
  mode: RowMode;
  topYIn: number;
  bottomYIn: number;
  baselineYIn: number;
  modelBaselineYIn: number | null;
  startMarkerXIn: number | null;
  startMarkerYIn: number | null;
  words: WordLayout[];
}

export interface RowBlock {
  paragraphIndex: number;
  lineInParagraph: number;
  topYIn: number;
  bottomYIn: number;
  rows: SheetRow[];
}

export interface HeaderLayout {
  topYIn: number;
  bottomYIn: number;
  showNameDate: boolean;
  title: string;
}

export interface PageLayout {
  pageIndex: number;
  widthIn: number;
  heightIn: number;
  marginIn: number;
  header: HeaderLayout | null;
  blocks: RowBlock[];
}

export interface LayoutWarning {
  type: 'word-split';
  word: string;
  message: string;
}

export interface DocumentLayout {
  pageWidthIn: number;
  pageHeightIn: number;
  marginIn: number;
  xHeightIn: number;
  ascenderIn: number;
  descenderIn: number;
  pages: PageLayout[];
  warnings: LayoutWarning[];
  sentenceCount: number;
  wordCount: number;
}

export interface SizePreset {
  id: 'xl' | 'large' | 'medium' | 'small';
  label: string;
  shortLabel: string;
  xHeightIn: number;
}

export const SIZE_PRESETS: readonly SizePreset[] = [
  { id: 'xl', label: 'Extra large', shortLabel: 'XL', xHeightIn: 0.6 },
  { id: 'large', label: 'Large', shortLabel: 'L', xHeightIn: 0.5 },
  { id: 'medium', label: 'Medium', shortLabel: 'M', xHeightIn: 0.4 },
  { id: 'small', label: 'Small', shortLabel: 'S', xHeightIn: 0.32 },
] as const;

export interface RepeatPreset {
  id: string;
  label: string;
  rowModes: RowMode[];
}

export const REPEAT_PRESETS: readonly RepeatPreset[] = [
  { id: 'trace-copy', label: 'Trace → Copy', rowModes: ['trace', 'copy'] },
  { id: 'trace', label: 'Trace', rowModes: ['trace'] },
  { id: 'copy', label: 'Copy', rowModes: ['copy'] },
  { id: 'boxes', label: 'Boxes only', rowModes: ['boxes'] },
  { id: 'copy-boxes', label: 'Copy → Boxes', rowModes: ['copy', 'boxes'] },
  { id: 'trace-copy-boxes', label: 'Trace → Copy → Boxes', rowModes: ['trace', 'copy', 'boxes'] },
] as const;

export const PAGE_SIZES_IN: Record<PageOrientation, { widthIn: number; heightIn: number }> = {
  portrait: { widthIn: 8.5, heightIn: 11.0 },
  landscape: { widthIn: 11.0, heightIn: 8.5 },
};

export const SETTINGS_VERSION = 1 as const;

export const DEFAULT_SETTINGS: SheetSettings = {
  version: SETTINGS_VERSION,
  rowModes: ['trace', 'copy'],
  xHeightIn: 0.4,
  orientation: 'portrait',
  marginIn: 0.5,
  borderWeightPt: 2.25,
  wordGapMult: 0.9,
  lineGapMult: 0.55,
  showBaseline: true,
  showMidLine: false,
  showTopLine: false,
  showStartMarker: false,
  showHeader: false,
  headerTitle: '',
  caseTransform: 'as-typed',
  modelFontScale: 1.0,
  modelPosition: 'above',
  traceStyle: 'outline',
  startDotsOn: true,
};
