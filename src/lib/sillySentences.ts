/**
 * Short, decodable, kid-friendly silly sentences for the Silly-Sentence Dice.
 * Original sentences only — no third-party IP, no personal data.
 */
export const SILLY_SENTENCES: readonly string[] = [
  'The dinosaur ate a taco.',
  'A robot danced on the moon.',
  'The octopus wore eight socks.',
  'My blocks built a castle.',
  'A frog drove the bus.',
  'The penguin ate purple pancakes.',
  'A crab juggled three shells.',
  'My dog wore a tiny hat.',
  'The cat played a big drum.',
  'A turtle raced a rocket.',
  'The duck swam in green soup.',
  'A bear baked ten muffins.',
  'The shark brushed his teeth.',
  'A pig jumped over a puddle.',
  'The owl read a funny book.',
  'A goat rode a red bike.',
  'The snail won the big race.',
  'A fox hid in a tall boot.',
  'The whale sang a silly song.',
  'A duckling wore shiny boots.',
  'My robot made warm toast.',
  'The panda painted a blue star.',
  'A gecko climbed a giant cup.',
  'The hippo blew pink bubbles.',
  'A monkey stacked ten bricks.',
  'The moose drank cold cocoa.',
  'A beetle pushed a big grape.',
  'The otter built a tiny boat.',
];

export interface SentenceDeck {
  next: () => string;
  remaining: () => number;
  reset: () => void;
}

function shuffleIndices(count: number, rng: () => number, avoidFirst?: number): number[] {
  const arr = Array.from({ length: count }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  // Avoid immediate back-to-back repeat across a reshuffle boundary
  if (avoidFirst !== undefined && arr.length > 1 && arr[0] === avoidFirst) {
    const swapIdx = 1 + Math.floor(rng() * (arr.length - 1));
    const tmp = arr[0];
    arr[0] = arr[swapIdx];
    arr[swapIdx] = tmp;
  }
  return arr;
}

/**
 * Creates a non-repeating deck over `sentences`: every sentence is drawn once
 * before the deck reshuffles, with no immediate repeat across the boundary.
 */
export function createSentenceDeck(
  sentences: readonly string[] = SILLY_SENTENCES,
  rng: () => number = Math.random,
): SentenceDeck {
  let queue: number[] = [];
  let lastIndex: number | undefined;

  const refill = () => {
    queue = shuffleIndices(sentences.length, rng, lastIndex);
  };

  return {
    next: () => {
      if (sentences.length === 0) return '';
      if (queue.length === 0) refill();
      const idx = queue.shift()!;
      lastIndex = idx;
      return sentences[idx];
    },
    remaining: () => queue.length,
    reset: () => {
      queue = [];
      lastIndex = undefined;
    },
  };
}
