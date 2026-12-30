import type { WorldId } from './themes.ts';

export interface StickerDef {
  id: string;
  world: WorldId;
  label: string;
}

export const WORLD_STICKERS: Record<WorldId, readonly StickerDef[]> = {
  dino: [
    { id: 'dino-egg', world: 'dino', label: 'Speckled Egg' },
    { id: 'dino-footprint', world: 'dino', label: 'Dino Print' },
    { id: 'dino-volcano', world: 'dino', label: 'Volcano' },
    { id: 'dino-fern', world: 'dino', label: 'Jungle Fern' },
    { id: 'dino-amber', world: 'dino', label: 'Amber Gem' },
    { id: 'dino-fossil', world: 'dino', label: 'Spiral Fossil' },
  ],
  space: [
    { id: 'space-rocket', world: 'space', label: 'Rocket' },
    { id: 'space-planet', world: 'space', label: 'Ringed Planet' },
    { id: 'space-star', world: 'space', label: 'Shooting Star' },
    { id: 'space-moon', world: 'space', label: 'Crescent Moon' },
    { id: 'space-satellite', world: 'space', label: 'Satellite' },
    { id: 'space-helmet', world: 'space', label: 'Space Helmet' },
  ],
  ocean: [
    { id: 'ocean-star', world: 'ocean', label: 'Sea Star' },
    { id: 'ocean-shell', world: 'ocean', label: 'Pearl Shell' },
    { id: 'ocean-treasure', world: 'ocean', label: 'Treasure Chest' },
    { id: 'ocean-coral', world: 'ocean', label: 'Coral Reef' },
    { id: 'ocean-sub', world: 'ocean', label: 'Submarine' },
    { id: 'ocean-whale', world: 'ocean', label: 'Friendly Whale' },
  ],
  builder: [
    { id: 'builder-brick', world: 'builder', label: 'Red Brick' },
    { id: 'builder-tower', world: 'builder', label: 'Block Tower' },
    { id: 'builder-gear', world: 'builder', label: 'Golden Gear' },
    { id: 'builder-flag', world: 'builder', label: 'Castle Flag' },
    { id: 'builder-wheel', world: 'builder', label: 'Turbo Wheel' },
    { id: 'builder-crown', world: 'builder', label: 'Block Crown' },
  ],
};

export interface StickerCollection {
  version: 1;
  /** Ordered list of earned sticker IDs. */
  earnedIds: string[];
  /** Normalized `world::sentence` keys already rewarded (prevents reprint farming). */
  awardedKeys: string[];
}

export const STICKERS_STORAGE_KEY = 'dhb:v1:stickers';

const ALL_STICKER_IDS = new Set<string>(
  Object.values(WORLD_STICKERS).flatMap((list) => list.map((s) => s.id)),
);

export function createEmptyStickerCollection(): StickerCollection {
  return { version: 1, earnedIds: [], awardedKeys: [] };
}

export function normalizeAwardKey(world: WorldId, sentence: string): string {
  const normalized = sentence.trim().replace(/\s+/g, ' ').toLowerCase();
  return `${world}::${normalized}`;
}

export function loadStickers(): StickerCollection {
  try {
    const raw = window.localStorage.getItem(STICKERS_STORAGE_KEY);
    if (!raw) return createEmptyStickerCollection();
    const parsed = JSON.parse(raw) as Partial<StickerCollection>;
    if (parsed?.version !== 1) return createEmptyStickerCollection();
    const earnedIds = Array.isArray(parsed.earnedIds)
      ? Array.from(
          new Set(
            parsed.earnedIds.filter(
              (id): id is string => typeof id === 'string' && ALL_STICKER_IDS.has(id),
            ),
          ),
        )
      : [];
    const awardedKeys = Array.isArray(parsed.awardedKeys)
      ? Array.from(new Set(parsed.awardedKeys.filter((k): k is string => typeof k === 'string')))
      : [];
    return { version: 1, earnedIds, awardedKeys };
  } catch {
    return createEmptyStickerCollection();
  }
}

export function saveStickers(collection: StickerCollection): void {
  try {
    window.localStorage.setItem(STICKERS_STORAGE_KEY, JSON.stringify(collection));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function resetStickers(): StickerCollection {
  const empty = createEmptyStickerCollection();
  saveStickers(empty);
  return empty;
}

export interface AwardResult {
  collection: StickerCollection;
  awarded: StickerDef | null;
  alreadyRewarded: boolean;
}

/**
 * Awards the next unearned sticker from the current world's set, at most once
 * per unique normalized `sentence + world` pair.
 */
export function awardStickerForPrint(
  collection: StickerCollection,
  world: WorldId,
  sentence: string,
): AwardResult {
  const trimmed = sentence.trim();
  if (!trimmed) {
    return { collection, awarded: null, alreadyRewarded: false };
  }

  const key = normalizeAwardKey(world, trimmed);
  if (collection.awardedKeys.includes(key)) {
    return { collection, awarded: null, alreadyRewarded: true };
  }

  const worldPool = WORLD_STICKERS[world];
  const nextSticker = worldPool.find((s) => !collection.earnedIds.includes(s.id)) ?? null;

  const nextCollection: StickerCollection = {
    version: 1,
    earnedIds: nextSticker ? [...collection.earnedIds, nextSticker.id] : [...collection.earnedIds],
    awardedKeys: [...collection.awardedKeys, key],
  };

  return {
    collection: nextCollection,
    awarded: nextSticker,
    alreadyRewarded: false,
  };
}
