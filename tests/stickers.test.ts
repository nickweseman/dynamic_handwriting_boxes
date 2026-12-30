import { beforeEach, describe, expect, it } from 'vitest';
import {
  WORLD_STICKERS,
  awardStickerForPrint,
  createEmptyStickerCollection,
  loadStickers,
  resetStickers,
  saveStickers,
} from '../src/lib/stickers.ts';
import { KID_THEMES } from '../src/lib/themes.ts';

describe('sticker collection', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'window', {
      value: {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => store.set(k, v),
          removeItem: (k: string) => store.delete(k),
          clear: () => store.clear(),
        },
      },
      configurable: true,
    });
  });

  it('defines at least 6 unique stickers per world', () => {
    const allIds = new Set<string>();
    for (const w of KID_THEMES) {
      expect(WORLD_STICKERS[w.id].length).toBeGreaterThanOrEqual(6);
      for (const s of WORLD_STICKERS[w.id]) {
        expect(s.world).toBe(w.id);
        expect(allIds.has(s.id)).toBe(false);
        allIds.add(s.id);
      }
    }
  });

  it('awards once per unique sentence+world and prevents reprint farming', () => {
    let col = createEmptyStickerCollection();

    const first = awardStickerForPrint(col, 'dino', 'The dinosaur ate a taco.');
    expect(first.awarded?.id).toBe(WORLD_STICKERS.dino[0].id);
    expect(first.alreadyRewarded).toBe(false);
    col = first.collection;

    // Reprinting exact same sentence (even with extra spaces / case) in same world does not farm
    const repeat = awardStickerForPrint(col, 'dino', '  the  DINOSAUR ate a taco. ');
    expect(repeat.awarded).toBeNull();
    expect(repeat.alreadyRewarded).toBe(true);
    expect(repeat.collection.earnedIds).toHaveLength(1);

    // Same sentence in a different world awards a sticker from that world
    const otherWorld = awardStickerForPrint(col, 'space', 'The dinosaur ate a taco.');
    expect(otherWorld.awarded?.id).toBe(WORLD_STICKERS.space[0].id);
    expect(otherWorld.alreadyRewarded).toBe(false);
    col = otherWorld.collection;

    // New sentence in dino awards the second dino sticker
    const secondDino = awardStickerForPrint(col, 'dino', 'A frog drove the bus.');
    expect(secondDino.awarded?.id).toBe(WORLD_STICKERS.dino[1].id);
    expect(secondDino.collection.earnedIds).toHaveLength(3);
  });

  it('ignores empty/whitespace sentences', () => {
    const col = createEmptyStickerCollection();
    const res = awardStickerForPrint(col, 'ocean', '   ');
    expect(res.awarded).toBeNull();
    expect(res.collection.earnedIds).toHaveLength(0);
  });

  it('persists across reload and resets cleanly', () => {
    let col = createEmptyStickerCollection();
    col = awardStickerForPrint(col, 'builder', 'My blocks built a castle.').collection;
    saveStickers(col);

    const reloaded = loadStickers();
    expect(reloaded.earnedIds).toEqual([WORLD_STICKERS.builder[0].id]);
    expect(reloaded.awardedKeys).toEqual(['builder::my blocks built a castle.']);

    const cleared = resetStickers();
    expect(cleared.earnedIds).toEqual([]);
    expect(loadStickers().earnedIds).toEqual([]);
  });
});
