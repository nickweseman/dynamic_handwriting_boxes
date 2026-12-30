import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, layoutDocument } from '../src/engine/index.ts';
import { computePreviewCrop } from '../src/components/WorldArt.tsx';

describe('computePreviewCrop (screen preview auto-fit)', () => {
  it('crops tightly around a 5-8 word sentence without clipping any block', () => {
    const doc = layoutDocument('The big green frog jumps high today.', DEFAULT_SETTINGS);
    const page = doc.pages[0];
    const crop = computePreviewCrop(page);

    expect(crop.x).toBeGreaterThanOrEqual(0);
    expect(crop.y).toBeGreaterThanOrEqual(0);
    expect(crop.x + crop.width).toBeLessThanOrEqual(page.widthIn + 1e-6);
    expect(crop.y + crop.height).toBeLessThanOrEqual(page.heightIn + 1e-6);

    // Every laid-out block must fit completely inside the screen preview crop
    for (const block of page.blocks) {
      expect(block.topYIn).toBeGreaterThanOrEqual(crop.y);
      expect(block.bottomYIn).toBeLessThanOrEqual(crop.y + crop.height);
    }

    // Much shorter than the full 11-inch page so typical sentences show with zero inner scrollbar
    expect(crop.height).toBeLessThan(page.heightIn * 0.7);
  });

  it('includes the optional Name/Date header when enabled', () => {
    const doc = layoutDocument('Many people help me write.', {
      ...DEFAULT_SETTINGS,
      showHeader: true,
      headerTitle: 'Practice',
    });
    const page = doc.pages[0];
    const crop = computePreviewCrop(page);

    expect(page.header).not.toBeNull();
    expect(crop.y).toBeLessThanOrEqual(page.header!.topYIn);
    expect(crop.y + crop.height).toBeGreaterThanOrEqual(
      page.blocks[page.blocks.length - 1].bottomYIn,
    );
  });
});
