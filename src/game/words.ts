import data from '../data/word_pairs.json';
import { pickOne, type Rng } from './random';
import type { WordPair } from './setup';

export interface Category {
  id: string;
  name: string;
  emoji: string;
  pairs: [string, string][];
}

export const categories = data.categories as Category[];

export function pairKey([a, b]: readonly [string, string]): string {
  return `${a}|${b}`.toLowerCase();
}

/**
 * Picks a random pair from the chosen categories, skipping pairs already played
 * until every pair in those categories has been used. Returns the updated used list.
 */
export function pickPair(
  categoryIds: readonly string[],
  used: readonly string[],
  rng: Rng = Math.random,
  from: readonly Category[] = categories,
): { pair: WordPair; used: string[] } {
  const all = from
    .filter((category) => categoryIds.includes(category.id))
    .flatMap((category) => category.pairs.map((words): WordPair => ({ words, categoryName: category.name })));
  if (all.length === 0) throw new Error('Pick at least one category.');

  const usedKeys = new Set(used);
  let fresh = all.filter((pair) => !usedKeys.has(pairKey(pair.words)));
  let kept = [...used];
  if (fresh.length === 0) {
    // Every pair here has been played: start these categories over.
    const keys = new Set(all.map((pair) => pairKey(pair.words)));
    kept = kept.filter((key) => !keys.has(key));
    fresh = all;
  }
  const pair = pickOne(fresh, rng);
  return { pair, used: [...kept, pairKey(pair.words)] };
}
