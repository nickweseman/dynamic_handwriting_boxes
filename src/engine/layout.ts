import { applyCaseTransform } from './caseTransform.ts';
import { classifyChar, segmentGraphemes } from './classify.ts';
import {
  PAGE_SIZES_IN,
  type BoxGlyph,
  type CharClass,
  type DocumentLayout,
  type HeaderLayout,
  type LayoutWarning,
  type PageLayout,
  type RowBlock,
  type RowMode,
  type SheetRow,
  type SheetSettings,
  type WordLayout,
} from './types.ts';
import { getCharWidthMult } from './widths.ts';

export const ASCENDER_MULT = 2.0;
const DESCENDER_MULT = 0.6;
const PUNCT_LOW_TOP_MULT = 0.45;
const PUNCT_HIGH_BOTTOM_MULT = 1.55;
const MID_TOP_MULT = 0.725;
const MID_BOTTOM_MULT = 0.275;

const SENTENCE_EXTRA_GAP_MULT = 0.4;
const REPEAT_INNER_GAP_MULT = 0.3;
const PARAGRAPH_EXTRA_GAP_MULT = 0.45;
const MODEL_ROW_HEIGHT_MULT = 1.25;
const MODEL_BASELINE_OFFSET_MULT = 0.88;
/** Below-the-boxes model words sit this much lower in their zone so ascenders clear the descender boxes. */
const MODEL_BELOW_EXTRA_DROP_MULT = 0.14;
const HEADER_HEIGHT_IN = 0.55;
const CONTINUATION_RESERVE_MULT = 0.28;

interface MeasuredChar {
  char: string;
  charClass: CharClass;
  widthIn: number;
  topOffsetIn: number;
  bottomOffsetIn: number;
  omitTraceGlyph: boolean;
}

interface MeasuredWord {
  text: string;
  chars: MeasuredChar[];
  widthIn: number;
  endsSentence: boolean;
  continuationAfter: boolean;
}

interface WrappedLine {
  paragraphIndex: number;
  lineInParagraph: number;
  words: MeasuredWord[];
}

export function getBoxVerticalOffsets(
  charClass: CharClass,
  xHeightIn: number,
): { topOffsetIn: number; bottomOffsetIn: number } {
  const H = xHeightIn;
  switch (charClass) {
    case 'tall':
    case 'symbol':
      return { topOffsetIn: -ASCENDER_MULT * H, bottomOffsetIn: 0 };
    case 'x-height':
      return { topOffsetIn: -H, bottomOffsetIn: 0 };
    case 'descender':
      return { topOffsetIn: -H, bottomOffsetIn: DESCENDER_MULT * H };
    case 'full':
      return { topOffsetIn: -ASCENDER_MULT * H, bottomOffsetIn: DESCENDER_MULT * H };
    case 'punct-low':
      return { topOffsetIn: -PUNCT_LOW_TOP_MULT * H, bottomOffsetIn: 0 };
    case 'punct-high':
      return { topOffsetIn: -ASCENDER_MULT * H, bottomOffsetIn: -PUNCT_HIGH_BOTTOM_MULT * H };
    case 'mid':
      return { topOffsetIn: -MID_TOP_MULT * H, bottomOffsetIn: -MID_BOTTOM_MULT * H };
  }
}

function wordEndsSentence(word: string): boolean {
  // Check if word ends with . ! ? optionally followed by closing quotes/parens
  return /[.!?]["'\u201D\u2019)\]]*$/.test(word);
}

function measureWord(word: string, xHeightIn: number): MeasuredWord {
  const graphemes = segmentGraphemes(word);
  let widthIn = 0;
  const chars: MeasuredChar[] = graphemes.map((g) => {
    const info = classifyChar(g);
    const charWidth = getCharWidthMult(info.baseChar) * xHeightIn;
    const { topOffsetIn, bottomOffsetIn } = getBoxVerticalOffsets(info.charClass, xHeightIn);
    widthIn += charWidth;
    return {
      char: g,
      charClass: info.charClass,
      widthIn: charWidth,
      topOffsetIn,
      bottomOffsetIn,
      omitTraceGlyph: info.omitTraceGlyph,
    };
  });
  return {
    text: word,
    chars,
    widthIn,
    endsSentence: wordEndsSentence(word),
    continuationAfter: false,
  };
}

function splitOversizedWord(
  word: MeasuredWord,
  maxLineWidthIn: number,
  xHeightIn: number,
  warnings: LayoutWarning[],
): MeasuredWord[] {
  warnings.push({
    type: 'word-split',
    word: word.text,
    message: `"${word.text}" is wider than one line at x-height ${xHeightIn.toFixed(2)} in and was split across lines.`,
  });

  const reserve = CONTINUATION_RESERVE_MULT * xHeightIn;
  const segments: MeasuredWord[] = [];
  let cursor = 0;

  while (cursor < word.chars.length) {
    let segWidth = 0;
    const segChars: MeasuredChar[] = [];

    while (cursor < word.chars.length) {
      const ch = word.chars[cursor];
      const remainingAfter = word.chars.length - (cursor + 1);
      const limit = remainingAfter > 0 ? maxLineWidthIn - reserve : maxLineWidthIn;
      if (segChars.length > 0 && segWidth + ch.widthIn > limit) {
        break;
      }
      segChars.push(ch);
      segWidth += ch.widthIn;
      cursor++;
    }

    const isLast = cursor >= word.chars.length;
    segments.push({
      text: segChars.map((c) => c.char).join(''),
      chars: segChars,
      widthIn: segWidth,
      endsSentence: isLast ? word.endsSentence : false,
      continuationAfter: !isLast,
    });
  }

  return segments;
}

function computeRowHeight(mode: RowMode, xHeightIn: number, modelFontScale: number): number {
  const bodyIn = (ASCENDER_MULT + DESCENDER_MULT) * xHeightIn;
  if (mode === 'copy') {
    return MODEL_ROW_HEIGHT_MULT * xHeightIn * modelFontScale + bodyIn;
  }
  return bodyIn;
}

function computeBlockHeight(settings: SheetSettings): number {
  const modes = settings.rowModes.length > 0 ? settings.rowModes : (['trace', 'copy'] as RowMode[]);
  const H = settings.xHeightIn;
  const innerGap = REPEAT_INNER_GAP_MULT * H;
  let total = 0;
  for (let i = 0; i < modes.length; i++) {
    total += computeRowHeight(modes[i], H, settings.modelFontScale);
    if (i < modes.length - 1) total += innerGap;
  }
  return total;
}

function materializeWords(
  words: MeasuredWord[],
  startXIn: number,
  xHeightIn: number,
  wordGapMult: number,
): WordLayout[] {
  const baseWordGap = wordGapMult * xHeightIn;
  const sentenceExtraGap = SENTENCE_EXTRA_GAP_MULT * xHeightIn;
  let x = startXIn;

  return words.map((w, idx) => {
    const wordStartX = x;
    let boxX = x;
    const boxes: BoxGlyph[] = w.chars.map((c) => {
      const box: BoxGlyph = {
        char: c.char,
        charClass: c.charClass,
        xIn: boxX,
        widthIn: c.widthIn,
        topOffsetIn: c.topOffsetIn,
        bottomOffsetIn: c.bottomOffsetIn,
        omitTraceGlyph: c.omitTraceGlyph,
      };
      boxX += c.widthIn;
      return box;
    });

    x = boxX;
    if (idx < words.length - 1) {
      x += baseWordGap + (w.endsSentence ? sentenceExtraGap : 0);
    }

    return {
      text: w.text,
      xIn: wordStartX,
      widthIn: w.widthIn,
      boxes,
      continuationAfter: w.continuationAfter,
      endsSentence: w.endsSentence,
    };
  });
}

function buildRowBlock(
  line: WrappedLine,
  topYIn: number,
  startXIn: number,
  startMarkerXIn: number | null,
  settings: SheetSettings,
): RowBlock {
  const modes = settings.rowModes.length > 0 ? settings.rowModes : (['trace', 'copy'] as RowMode[]);
  const H = settings.xHeightIn;
  const innerGap = REPEAT_INNER_GAP_MULT * H;
  const ascenderIn = ASCENDER_MULT * H;
  const descenderIn = DESCENDER_MULT * H;

  const words = materializeWords(line.words, startXIn, H, settings.wordGapMult);

  let y = topYIn;
  const rows: SheetRow[] = modes.map((mode, idx) => {
    const rowTop = y;
    let modelBaselineYIn: number | null = null;
    let boxTop = rowTop;

    const modelBelow = mode === 'copy' && settings.modelPosition === 'below';
    const modelHeight = MODEL_ROW_HEIGHT_MULT * H * settings.modelFontScale;
    const modelBaselineOffset = MODEL_BASELINE_OFFSET_MULT * H * settings.modelFontScale;

    if (mode === 'copy' && !modelBelow) {
      modelBaselineYIn = rowTop + modelBaselineOffset;
      boxTop = rowTop + modelHeight;
    }

    const baselineYIn = boxTop + ascenderIn;
    let rowBottom = baselineYIn + descenderIn;

    if (modelBelow) {
      // Same row height as "above"; the model zone just moves under the boxes.
      modelBaselineYIn = rowBottom + modelBaselineOffset + MODEL_BELOW_EXTRA_DROP_MULT * H * settings.modelFontScale;
      rowBottom += modelHeight;
    }

    y = rowBottom + (idx < modes.length - 1 ? innerGap : 0);

    return {
      mode,
      topYIn: rowTop,
      bottomYIn: rowBottom,
      baselineYIn,
      modelBaselineYIn,
      startMarkerXIn,
      startMarkerYIn: startMarkerXIn !== null ? baselineYIn - 0.5 * H : null,
      words,
    };
  });

  return {
    paragraphIndex: line.paragraphIndex,
    lineInParagraph: line.lineInParagraph,
    topYIn,
    bottomYIn: rows[rows.length - 1].bottomYIn,
    rows,
  };
}

function countSentences(paragraphs: string[][]): number {
  let count = 0;
  for (const words of paragraphs) {
    if (words.length === 0) continue;
    let endedInParagraph = 0;
    for (const w of words) {
      if (wordEndsSentence(w)) endedInParagraph++;
    }
    // If a non-empty paragraph has no terminal punctuation, it still counts as 1 sentence
    count += Math.max(1, endedInParagraph);
  }
  return count;
}

export interface LayoutOptions {
  /**
   * Top/bottom margin in inches, when it must differ from `settings.marginIn` (left/right).
   * Used only by the iPad AirPrint path (src/lib/printArea.ts), where iOS prints true size only
   * inside a shorter area. Defaults to `settings.marginIn`.
   */
  marginYIn?: number;
}

export function layoutDocument(
  rawText: string,
  settings: SheetSettings,
  options: LayoutOptions = {},
): DocumentLayout {
  const { widthIn: pageWidthIn, heightIn: pageHeightIn } = PAGE_SIZES_IN[settings.orientation];
  const marginIn = settings.marginIn;
  const marginYIn = options.marginYIn ?? marginIn;
  const H = settings.xHeightIn;
  const ascenderIn = ASCENDER_MULT * H;
  const descenderIn = DESCENDER_MULT * H;

  const printableWidthIn = pageWidthIn - 2 * marginIn;
  const startMarkerGutterIn = settings.showStartMarker ? Math.max(0.18, 0.36 * H) : 0;
  const startMarkerXIn = settings.showStartMarker ? marginIn + startMarkerGutterIn * 0.32 : null;
  const contentStartXIn = marginIn + startMarkerGutterIn;
  const availableLineWidthIn = Math.max(0.5, printableWidthIn - startMarkerGutterIn);

  const sheetText = applyCaseTransform(rawText, settings.caseTransform);

  // Split into non-empty paragraphs (Enter starts a new paragraph; multiple blank lines collapse cleanly)
  const rawParagraphs = sheetText
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trim().split(/\s+/).filter(Boolean))
    .filter((words) => words.length > 0);

  const wordCount = rawParagraphs.reduce((sum, p) => sum + p.length, 0);
  const sentenceCount = countSentences(rawParagraphs);
  const warnings: LayoutWarning[] = [];

  const hasHeader = settings.showHeader || settings.headerTitle.trim().length > 0;
  const headerLayout: HeaderLayout | null = hasHeader
    ? {
        topYIn: marginYIn,
        bottomYIn: marginYIn + HEADER_HEIGHT_IN,
        showNameDate: settings.showHeader,
        title: settings.headerTitle.trim(),
      }
    : null;

  if (wordCount === 0) {
    return {
      pageWidthIn,
      pageHeightIn,
      marginIn,
      xHeightIn: H,
      ascenderIn,
      descenderIn,
      pages: [
        {
          pageIndex: 0,
          widthIn: pageWidthIn,
          heightIn: pageHeightIn,
          marginIn,
          header: headerLayout,
          blocks: [],
        },
      ],
      warnings,
      sentenceCount: 0,
      wordCount: 0,
    };
  }

  // Wrap words into visual lines per paragraph
  const baseWordGap = settings.wordGapMult * H;
  const sentenceExtraGap = SENTENCE_EXTRA_GAP_MULT * H;
  const wrappedLines: WrappedLine[] = [];

  rawParagraphs.forEach((paraWords, paragraphIndex) => {
    let lineInParagraph = 0;
    let currentWords: MeasuredWord[] = [];
    let currentWidth = 0;

    const flushLine = () => {
      if (currentWords.length === 0) return;
      wrappedLines.push({
        paragraphIndex,
        lineInParagraph,
        words: currentWords,
      });
      lineInParagraph++;
      currentWords = [];
      currentWidth = 0;
    };

    for (const rawWord of paraWords) {
      const measured = measureWord(rawWord, H);
      if (measured.widthIn > availableLineWidthIn) {
        flushLine();
        const splitSegments = splitOversizedWord(measured, availableLineWidthIn, H, warnings);
        for (let s = 0; s < splitSegments.length; s++) {
          const seg = splitSegments[s];
          if (s < splitSegments.length - 1) {
            wrappedLines.push({
              paragraphIndex,
              lineInParagraph,
              words: [seg],
            });
            lineInParagraph++;
          } else {
            currentWords = [seg];
            currentWidth = seg.widthIn;
          }
        }
        continue;
      }

      if (currentWords.length === 0) {
        currentWords.push(measured);
        currentWidth = measured.widthIn;
      } else {
        const prev = currentWords[currentWords.length - 1];
        const gap = baseWordGap + (prev.endsSentence ? sentenceExtraGap : 0);
        if (currentWidth + gap + measured.widthIn <= availableLineWidthIn + 1e-9) {
          currentWords.push(measured);
          currentWidth += gap + measured.widthIn;
        } else {
          flushLine();
          currentWords.push(measured);
          currentWidth = measured.widthIn;
        }
      }
    }

    flushLine();
  });

  // Paginate wrapped lines into exact inch pages
  const blockHeight = computeBlockHeight(settings);
  const lineGap = settings.lineGapMult * H;
  const paraExtraGap = PARAGRAPH_EXTRA_GAP_MULT * H;
  const pageBottomLimit = pageHeightIn - marginYIn;

  const pages: PageLayout[] = [];
  let currentBlocks: RowBlock[] = [];
  let currentY = headerLayout ? headerLayout.bottomYIn + 0.15 : marginYIn;

  const pushCurrentPage = () => {
    pages.push({
      pageIndex: pages.length,
      widthIn: pageWidthIn,
      heightIn: pageHeightIn,
      marginIn,
      header: pages.length === 0 ? headerLayout : null,
      blocks: currentBlocks,
    });
    currentBlocks = [];
    currentY = marginYIn;
  };

  for (let i = 0; i < wrappedLines.length; i++) {
    const line = wrappedLines[i];
    const prevBlock = currentBlocks.length > 0 ? currentBlocks[currentBlocks.length - 1] : null;
    const isNewParagraph = prevBlock !== null && prevBlock.paragraphIndex !== line.paragraphIndex;
    const gapBefore = prevBlock === null ? 0 : lineGap + (isNewParagraph ? paraExtraGap : 0);

    // Check if this block fits on the current page
    const neededY = currentY + gapBefore + blockHeight;
    if (currentBlocks.length > 0 && neededY > pageBottomLimit + 1e-9) {
      pushCurrentPage();
    }

    // Orphan control: keep a paragraph's first line with its second when both fit on a fresh page
    if (
      line.lineInParagraph === 0 &&
      currentBlocks.length > 0 &&
      i + 1 < wrappedLines.length &&
      wrappedLines[i + 1].paragraphIndex === line.paragraphIndex
    ) {
      const gapIfKept = lineGap + (prevBlock && prevBlock.paragraphIndex !== line.paragraphIndex ? paraExtraGap : 0);
      const twoLineEndOnCurrent = currentY + gapIfKept + blockHeight + lineGap + blockHeight;
      const twoLineHeightFresh = blockHeight + lineGap + blockHeight;
      const freshCapacity = pageHeightIn - 2 * marginYIn;
      if (twoLineEndOnCurrent > pageBottomLimit + 1e-9 && twoLineHeightFresh <= freshCapacity + 1e-9) {
        pushCurrentPage();
      }
    }

    const activePrev = currentBlocks.length > 0 ? currentBlocks[currentBlocks.length - 1] : null;
    const activeGap =
      activePrev === null
        ? 0
        : lineGap + (activePrev.paragraphIndex !== line.paragraphIndex ? paraExtraGap : 0);

    const blockTop = currentY + activeGap;
    const block = buildRowBlock(line, blockTop, contentStartXIn, startMarkerXIn, settings);
    currentBlocks.push(block);
    currentY = block.bottomYIn;
  }

  if (currentBlocks.length > 0 || pages.length === 0) {
    pushCurrentPage();
  }

  return {
    pageWidthIn,
    pageHeightIn,
    marginIn,
    xHeightIn: H,
    ascenderIn,
    descenderIn,
    pages,
    warnings,
    sentenceCount,
    wordCount,
  };
}
