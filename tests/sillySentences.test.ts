import { describe, expect, it } from 'vitest';
import { SILLY_SENTENCES, createSentenceDeck } from '../src/lib/sillySentences.ts';

describe('silly-sentence dice deck', () => {
  it('ships at least 24 unique short decodable sentences', () => {
    expect(SILLY_SENTENCES.length).toBeGreaterThanOrEqual(24);
    expect(new Set(SILLY_SENTENCES).size).toBe(SILLY_SENTENCES.length);
    for (const s of SILLY_SENTENCES) {
      expect(s.trim().length).toBeGreaterThan(5);
      expect(s.split(/\s+/).length).toBeLessThanOrEqual(8);
    }
  });

  it('never repeats a sentence until the entire set is exhausted', () => {
    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const deck = createSentenceDeck(SILLY_SENTENCES, rng);
    const round1: string[] = [];
    for (let i = 0; i < SILLY_SENTENCES.length; i++) {
      round1.push(deck.next());
    }
    expect(new Set(round1).size).toBe(SILLY_SENTENCES.length);
    expect(deck.remaining()).toBe(0);

    // Round 2 starts without repeating the last sentence of Round 1
    const firstOfRound2 = deck.next();
    expect(firstOfRound2).not.toBe(round1[round1.length - 1]);

    const round2 = [firstOfRound2];
    for (let i = 1; i < SILLY_SENTENCES.length; i++) {
      round2.push(deck.next());
    }
    expect(new Set(round2).size).toBe(SILLY_SENTENCES.length);
  });
});
