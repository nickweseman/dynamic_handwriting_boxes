import { describe, expect, it } from 'vitest';
import {
  applyCaseTransform,
  DEFAULT_SETTINGS,
  getBoxVerticalOffsets,
  layoutDocument,
  type SheetSettings,
} from '../src/engine/index.ts';

function withSettings(overrides: Partial<SheetSettings>): SheetSettings {
  return { ...DEFAULT_SETTINGS, ...overrides };
}

describe('geometry and scaling', () => {
  it('derives all vertical offsets strictly from xHeightIn H', () => {
    const H = 0.5;
    expect(getBoxVerticalOffsets('tall', H)).toEqual({ topOffsetIn: -1.0, bottomOffsetIn: 0 });
    expect(getBoxVerticalOffsets('x-height', H)).toEqual({ topOffsetIn: -0.5, bottomOffsetIn: 0 });
    expect(getBoxVerticalOffsets('descender', H)).toEqual({ topOffsetIn: -0.5, bottomOffsetIn: 0.3 });
    expect(getBoxVerticalOffsets('punct-low', H)).toEqual({ topOffsetIn: -0.225, bottomOffsetIn: 0 });
    expect(getBoxVerticalOffsets('punct-high', H).topOffsetIn).toBeCloseTo(-1.0);
    expect(getBoxVerticalOffsets('punct-high', H).bottomOffsetIn).toBeCloseTo(-0.775);
    expect(getBoxVerticalOffsets('mid', H).topOffsetIn).toBeCloseTo(-0.3625);
    expect(getBoxVerticalOffsets('mid', H).bottomOffsetIn).toBeCloseTo(-0.1375);
  });

  it('shares exact horizontal edges between adjacent boxes in a word', () => {
    const doc = layoutDocument('Many', DEFAULT_SETTINGS);
    const word = doc.pages[0].blocks[0].rows[0].words[0];
    expect(word.boxes).toHaveLength(4);
    for (let i = 1; i < word.boxes.length; i++) {
      const prev = word.boxes[i - 1];
      const curr = word.boxes[i];
      expect(curr.xIn).toBeCloseTo(prev.xIn + prev.widthIn, 10);
    }
  });

  it('adds extra sentence gap after terminal punctuation . ! ?', () => {
    const settings = withSettings({ xHeightIn: 0.32 });
    const doc = layoutDocument('Hi. Go', settings);
    const words = doc.pages[0].blocks[0].rows[0].words;
    expect(words).toHaveLength(2);
    const actualGap = words[1].xIn - (words[0].xIn + words[0].widthIn);
    const expectedGap = (settings.wordGapMult + 0.4) * settings.xHeightIn;
    expect(actualGap).toBeCloseTo(expectedGap, 6);
  });

  it('defaults to Trace -> Copy repeat rows at Medium (0.40 in) x-height', () => {
    expect(DEFAULT_SETTINGS.rowModes).toEqual(['trace', 'copy']);
    expect(DEFAULT_SETTINGS.xHeightIn).toBe(0.4);
    expect(DEFAULT_SETTINGS.showHeader).toBe(false);

    const doc = layoutDocument('Hello.', DEFAULT_SETTINGS);
    const rows = doc.pages[0].blocks[0].rows;
    expect(rows.map((r) => r.mode)).toEqual(['trace', 'copy']);
    expect(rows[0].modelBaselineYIn).toBeNull();
    expect(rows[1].modelBaselineYIn).not.toBeNull();
  });
});

describe('SPEC.md acceptance examples', () => {
  it('1. "Many people help me write." — capitals tall, p/y descenders, period low', () => {
    const doc = layoutDocument('Many people help me write.', DEFAULT_SETTINGS);
    expect(doc.warnings).toHaveLength(0);
    expect(doc.wordCount).toBe(5);
    expect(doc.sentenceCount).toBe(1);

    const allWords = doc.pages.flatMap((p) => p.blocks.map((b) => b.rows[0].words)).flat();
    expect(allWords.map((w) => w.text)).toEqual(['Many', 'people', 'help', 'me', 'write.']);

    const many = allWords[0];
    expect(many.boxes.map((b) => b.charClass)).toEqual(['tall', 'x-height', 'x-height', 'descender']);

    const people = allWords[1];
    expect(people.boxes[0].charClass).toBe('descender');
    expect(people.boxes[3].charClass).toBe('descender');
    expect(people.boxes[4].charClass).toBe('tall');

    const write = allWords[4];
    expect(write.boxes[write.boxes.length - 1].char).toBe('.');
    expect(write.boxes[write.boxes.length - 1].charClass).toBe('punct-low');
  });

  it('2. "I don\'t like it." — apostrophe high box, I narrow tall, t tall narrow', () => {
    const doc = layoutDocument("I don't like it.", DEFAULT_SETTINGS);
    const allWords = doc.pages.flatMap((p) => p.blocks.map((b) => b.rows[0].words)).flat();
    const IBox = allWords[0].boxes[0];
    expect(IBox.charClass).toBe('tall');
    expect(IBox.widthIn).toBeCloseTo(0.82 * DEFAULT_SETTINGS.xHeightIn, 6);

    const dont = allWords[1];
    const apostrophe = dont.boxes.find((b) => b.char === "'")!;
    expect(apostrophe.charClass).toBe('punct-high');
    expect(apostrophe.bottomOffsetIn).toBeLessThan(0);

    const tBox = dont.boxes.find((b) => b.char === 't')!;
    expect(tBox.charClass).toBe('tall');
    expect(tBox.widthIn).toBeCloseTo(0.82 * DEFAULT_SETTINGS.xHeightIn, 6);
  });

  it('3. "My dog, Spot, has 3 balls!" — commas low attached, digit tall, ! tall narrow', () => {
    const doc = layoutDocument('My dog, Spot, has 3 balls!', DEFAULT_SETTINGS);
    const allWords = doc.pages.flatMap((p) => p.blocks.map((b) => b.rows[0].words)).flat();
    expect(allWords.map((w) => w.text)).toEqual(['My', 'dog,', 'Spot,', 'has', '3', 'balls!']);

    const dog = allWords[1];
    expect(dog.boxes[3].char).toBe(',');
    expect(dog.boxes[3].charClass).toBe('punct-low');

    const three = allWords[4];
    expect(three.boxes[0].charClass).toBe('tall');

    const balls = allWords[5];
    const bang = balls.boxes[balls.boxes.length - 1];
    expect(bang.char).toBe('!');
    expect(bang.charClass).toBe('tall');
    expect(bang.widthIn).toBeCloseTo(0.48 * DEFAULT_SETTINGS.xHeightIn, 6);
  });

  it('4. Two-paragraph text with blank line between paragraphs', () => {
    const text = 'First paragraph here.\n\nSecond paragraph starts new line.';
    const doc = layoutDocument(text, DEFAULT_SETTINGS);
    const allBlocks = doc.pages.flatMap((p) => p.blocks);
    const p0Blocks = allBlocks.filter((b) => b.paragraphIndex === 0);
    const p1Blocks = allBlocks.filter((b) => b.paragraphIndex === 1);
    expect(p0Blocks.length).toBeGreaterThan(0);
    expect(p1Blocks.length).toBeGreaterThan(0);

    // If on the same page, paragraph gap is strictly larger than standard line gap
    if (doc.pages[0].blocks.some((b) => b.paragraphIndex === 1)) {
      const lastP0 = doc.pages[0].blocks.filter((b) => b.paragraphIndex === 0).at(-1)!;
      const firstP1 = doc.pages[0].blocks.find((b) => b.paragraphIndex === 1)!;
      const gap = firstP1.topYIn - lastP0.bottomYIn;
      expect(gap).toBeGreaterThan(DEFAULT_SETTINGS.lineGapMult * DEFAULT_SETTINGS.xHeightIn);
    }
  });

  it('5. Very long word ("extraordinarily") at Large (0.50 in) portrait splits with continuation mark & warning, never shrinks', () => {
    const largeSettings = withSettings({ xHeightIn: 0.5 });
    const longWord = 'extraordinarily';
    const docExtra = layoutDocument(longWord, largeSettings);
    expect(docExtra.xHeightIn).toBe(0.5);

    const superLong = 'extraordinarilywonderful';
    const doc = layoutDocument(superLong, largeSettings);
    expect(doc.xHeightIn).toBe(0.5);
    expect(doc.warnings).toHaveLength(1);
    expect(doc.warnings[0].type).toBe('word-split');
    expect(doc.warnings[0].word).toBe(superLong);

    const blocks = doc.pages.flatMap((p) => p.blocks);
    expect(blocks.length).toBeGreaterThan(1);
    expect(blocks[0].rows[0].words[0].continuationAfter).toBe(true);
    expect(blocks[blocks.length - 1].rows[0].words[0].continuationAfter).toBe(false);

    // Verify box size never shrank
    const firstBox = blocks[0].rows[0].words[0].boxes[0];
    expect(firstBox.widthIn).toBeCloseTo(0.82 * 0.5, 6);
  });

  it('6. Empty text, whitespace-only text, and text with emoji — no crash, sensible empty state', () => {
    for (const empty of ['', '   \n\t  ']) {
      const doc = layoutDocument(empty, DEFAULT_SETTINGS);
      expect(doc.pages).toHaveLength(1);
      expect(doc.pages[0].blocks).toHaveLength(0);
      expect(doc.wordCount).toBe(0);
      expect(doc.sentenceCount).toBe(0);
      expect(doc.warnings).toHaveLength(0);
    }

    const emojiDoc = layoutDocument('Look 🐶!', DEFAULT_SETTINGS);
    const words = emojiDoc.pages[0].blocks[0].rows[0].words;
    expect(words).toHaveLength(2);
    const emojiBox = words[1].boxes[0];
    expect(emojiBox.char).toBe('🐶');
    expect(emojiBox.charClass).toBe('symbol');
    expect(emojiBox.omitTraceGlyph).toBe(true);
  });
});

describe('pagination and case transform', () => {
  it('paginates a multi-sentence paragraph cleanly across multiple US Letter pages', () => {
    const paragraph =
      'The big brown dog ran fast down the sunny path. ' +
      'He jumped over a small log and found a red ball. ' +
      'Then he brought the ball back to the porch and wagged his tail.';
    const doc = layoutDocument(paragraph, DEFAULT_SETTINGS);
    expect(doc.pages.length).toBeGreaterThan(1);
    expect(doc.sentenceCount).toBe(3);

    for (const page of doc.pages) {
      for (const block of page.blocks) {
        expect(block.topYIn).toBeGreaterThanOrEqual(page.marginIn - 1e-6);
        expect(block.bottomYIn).toBeLessThanOrEqual(page.heightIn - page.marginIn + 1e-6);
      }
    }
  });

  it('supports landscape orientation (11 x 8.5 in)', () => {
    const doc = layoutDocument('Many people help me write.', withSettings({ orientation: 'landscape' }));
    expect(doc.pageWidthIn).toBe(11);
    expect(doc.pageHeightIn).toBe(8.5);
  });

  it('applies case transforms without mutating original input', () => {
    const original = 'Hello World. i like Dogs!';
    expect(applyCaseTransform(original, 'as-typed')).toBe('Hello World. i like Dogs!');
    expect(applyCaseTransform(original, 'lowercase')).toBe('hello world. i like dogs!');
    expect(applyCaseTransform(original, 'sentence-case')).toBe('Hello world. I like dogs!');
    expect(original).toBe('Hello World. i like Dogs!');
  });
});

describe('layoutDocument marginYIn option (iPad print path)', () => {
  it('uses a separate top/bottom margin without changing line width', async () => {
    const { layoutDocument: layout, DEFAULT_SETTINGS: defaults } = await import('../src/engine/index.ts');
    const text = 'Many people help me write. '.repeat(30);
    const base = layout(text, defaults);
    const tall = layout(text, defaults, { marginYIn: 1.05 });
    const firstRowWords = (d: typeof base) => d.pages[0].blocks[0].rows[0].words.length;
    expect(firstRowWords(tall)).toBe(firstRowWords(base));
    expect(tall.pages[0].blocks[0].topYIn).toBeCloseTo(1.05, 6);
    for (const page of tall.pages) {
      for (const block of page.blocks) expect(block.bottomYIn).toBeLessThanOrEqual(11 - 1.05 + 1e-9);
    }
    expect(tall.pages.length).toBeGreaterThanOrEqual(base.pages.length);
  });
});

describe('modelPosition (Copy-mode model words above or below the boxes)', () => {
  it('puts the model baseline under the box descenders when below, same row height', async () => {
    const { layoutDocument: layout, DEFAULT_SETTINGS: defaults } = await import('../src/engine/index.ts');
    const text = 'Many people help me write.';
    const base = { ...defaults, rowModes: ['copy'] as const } as typeof defaults;
    const above = layout(text, { ...base, rowModes: ['copy'], modelPosition: 'above' }).pages[0].blocks[0].rows[0];
    const below = layout(text, { ...base, rowModes: ['copy'], modelPosition: 'below' }).pages[0].blocks[0].rows[0];
    const H = defaults.xHeightIn;

    expect(above.modelBaselineYIn!).toBeLessThan(above.baselineYIn - 2.0 * H); // above the tall-box tops
    expect(below.modelBaselineYIn!).toBeGreaterThan(below.baselineYIn + 0.6 * H); // under the descender boxes
    expect(below.bottomYIn - below.topYIn).toBeCloseTo(above.bottomYIn - above.topYIn, 9);
    expect(below.baselineYIn).toBeLessThan(above.baselineYIn); // boxes move up into the freed space
  });

  it('does not affect trace or boxes-only rows', async () => {
    const { layoutDocument: layout, DEFAULT_SETTINGS: defaults } = await import('../src/engine/index.ts');
    const rowsFor = (modelPosition: 'above' | 'below') =>
      layout('I don\'t like it.', { ...defaults, rowModes: ['trace', 'boxes'], modelPosition }).pages[0].blocks[0].rows;
    expect(rowsFor('below')).toEqual(rowsFor('above'));
  });
});
