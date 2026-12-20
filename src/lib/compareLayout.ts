import {
  ASCENDER_MULT,
  DEFAULT_SETTINGS,
  layoutDocument,
  PAGE_SIZES_IN,
  type LayoutOptions,
  type PageOrientation,
  type RowBlock,
  type SheetSettings,
} from '../engine/index.ts';
import { iosLayoutOptions, iosLayoutSettings } from './printArea.ts';

export interface CompareLineConfig {
  id: number;
  enabled: boolean;
  settings: SheetSettings;
}

export interface CompareSectionLayout {
  id: number;
  label: string;
  settings: SheetSettings;
  labelYIn: number;
  topYIn: number;
  bottomYIn: number;
  blocks: RowBlock[];
}

export interface ComparePageLayout {
  pageWidthIn: number;
  pageHeightIn: number;
  marginIn: number;
  marginYIn: number;
  titleYIn: number;
  sections: CompareSectionLayout[];
  contentBottomYIn: number;
  overflowsPage: boolean;
}

export const DEFAULT_COMPARE_TEXT = 'New Warm Day';

const TITLE_HEIGHT_IN = 0.3;
const SECTION_LABEL_HEIGHT_IN = 0.18;
const SECTION_LABEL_GAP_IN = 0.06;
const SECTION_GAP_IN = 0.2;

export function createDefaultCompareLines(): CompareLineConfig[] {
  const base: SheetSettings = {
    ...DEFAULT_SETTINGS,
    showBaseline: true,
    showMidLine: true,
    showTopLine: true,
    showHeader: false,
    headerTitle: '',
  };
  return [
    { id: 1, enabled: true, settings: { ...base, xHeightIn: 0.32, rowModes: ['trace', 'copy'] } },
    { id: 2, enabled: true, settings: { ...base, xHeightIn: 0.4, rowModes: ['trace', 'copy'] } },
    { id: 3, enabled: true, settings: { ...base, xHeightIn: 0.5, rowModes: ['trace', 'copy'] } },
  ];
}

export function formatCompareLineLabel(id: number, s: SheetSettings): string {
  const H = s.xHeightIn;
  const modes = s.rowModes.map((m) => (m === 'boxes' ? 'Boxes' : m[0].toUpperCase() + m.slice(1))).join(' → ');
  const parts: string[] = [
    `Line ${id}: ${H.toFixed(2)}" x-height (${(H * ASCENDER_MULT).toFixed(2)}" tall)`,
    modes,
  ];
  if (s.rowModes.includes('trace')) {
    parts.push(s.traceStyle === 'outline' ? (s.startDotsOn ? 'Outline + dots' : 'Outline') : 'Dotted');
  }
  if (s.rowModes.includes('copy')) {
    parts.push(`Model ${s.modelPosition} ${Math.round(s.modelFontScale * 100)}%`);
  }
  const guides: string[] = [];
  if (s.showBaseline) guides.push('base');
  if (s.showMidLine) guides.push('mid');
  if (s.showTopLine) guides.push('top');
  parts.push(guides.length > 0 ? `Guides: ${guides.join('/')}` : 'Guides: none');
  return parts.join(' · ');
}

function shiftBlockY(block: RowBlock, dy: number): RowBlock {
  return {
    ...block,
    topYIn: block.topYIn + dy,
    bottomYIn: block.bottomYIn + dy,
    rows: block.rows.map((r) => ({
      ...r,
      topYIn: r.topYIn + dy,
      bottomYIn: r.bottomYIn + dy,
      baselineYIn: r.baselineYIn + dy,
      modelBaselineYIn: r.modelBaselineYIn !== null ? r.modelBaselineYIn + dy : null,
      startMarkerYIn: r.startMarkerYIn !== null ? r.startMarkerYIn + dy : null,
    })),
  };
}

/**
 * Lay out up to 3 independently configured comparison lines onto one US Letter page,
 * using the real layoutDocument engine so every box and glyph is exact physical size.
 */
export function layoutComparePage(
  sampleText: string,
  lines: readonly CompareLineConfig[],
  orientation: PageOrientation,
  isIpad: boolean,
): ComparePageLayout {
  const { widthIn: pageWidthIn, heightIn: pageHeightIn } = PAGE_SIZES_IN[orientation];
  const baseMarginIn = 0.5;
  const sampleBase = isIpad ? iosLayoutSettings({ ...DEFAULT_SETTINGS, marginIn: baseMarginIn }) : { ...DEFAULT_SETTINGS, marginIn: baseMarginIn };
  const marginIn = sampleBase.marginIn;
  const marginYIn = isIpad ? iosLayoutOptions(sampleBase).marginYIn : baseMarginIn;
  const pageBottomLimit = pageHeightIn - marginYIn;

  const titleYIn = marginYIn + 0.18;
  let cursorY = marginYIn + TITLE_HEIGHT_IN;
  const sections: CompareSectionLayout[] = [];
  const text = sampleText.trim();

  for (const line of lines) {
    if (!line.enabled) continue;

    if (sections.length > 0) {
      cursorY += SECTION_GAP_IN;
    }

    const lineSettings: SheetSettings = {
      ...line.settings,
      orientation,
      marginIn,
      showHeader: false,
      headerTitle: '',
      showStartMarker: false,
    };
    const options: LayoutOptions = isIpad ? iosLayoutOptions(lineSettings) : {};

    const labelYIn = cursorY + 0.13;
    const blocksStartY = cursorY + SECTION_LABEL_HEIGHT_IN + SECTION_LABEL_GAP_IN;

    let shiftedBlocks: RowBlock[] = [];
    let sectionBottom = blocksStartY + 0.35;

    if (text.length > 0) {
      const doc = layoutDocument(text, lineSettings, options);
      const rawBlocks = doc.pages.flatMap((p) => p.blocks);
      if (rawBlocks.length > 0) {
        let blockCursor = blocksStartY;
        const lineGap = lineSettings.lineGapMult * lineSettings.xHeightIn;
        shiftedBlocks = rawBlocks.map((blk, idx) => {
          if (idx > 0) blockCursor += lineGap;
          const dy = blockCursor - blk.topYIn;
          const moved = shiftBlockY(blk, dy);
          blockCursor = moved.bottomYIn;
          return moved;
        });
        sectionBottom = shiftedBlocks[shiftedBlocks.length - 1].bottomYIn;
      }
    }

    sections.push({
      id: line.id,
      label: formatCompareLineLabel(line.id, lineSettings),
      settings: lineSettings,
      labelYIn,
      topYIn: cursorY,
      bottomYIn: sectionBottom,
      blocks: shiftedBlocks,
    });
    cursorY = sectionBottom;
  }

  return {
    pageWidthIn,
    pageHeightIn,
    marginIn,
    marginYIn,
    titleYIn,
    sections,
    contentBottomYIn: cursorY,
    overflowsPage: cursorY > pageBottomLimit + 1e-6,
  };
}
