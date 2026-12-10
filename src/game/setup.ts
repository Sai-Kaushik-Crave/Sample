import { shuffle, type Rng } from './random.js';
import { speakingOrder } from './rules.js';
import type { Game, Player, Role } from './types';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 20;

export interface RoleCounts {
  undercover: number;
  mrWhite: number;
}

export interface WordPair {
  words: readonly [string, string];
  categoryName: string;
}

/** Why this setup can't be played, or null if it's fine. */
export function validateRoles(playerCount: number, { undercover, mrWhite }: RoleCounts): string | null {
  if (playerCount < MIN_PLAYERS) return `You need at least ${MIN_PLAYERS} players.`;
  if (playerCount > MAX_PLAYERS) return `You can have at most ${MAX_PLAYERS} players.`;
  if (undercover < 0 || mrWhite < 0) return "Role counts can't be negative.";
  const impostors = undercover + mrWhite;
  if (impostors === 0) return 'Add at least one Undercover or Mr. White.';
  if (impostors * 2 >= playerCount) {
    return `Too many impostors: they must be fewer than half of the ${playerCount} players.`;
  }
  return null;
}

export function createGame(
  names: readonly string[],
  counts: RoleCounts,
  pair: WordPair,
  rng: Rng = Math.random,
): Game {
  const problem = validateRoles(names.length, counts);
  if (problem) throw new Error(problem);

  // Either word of a pair can be the Civilians' one, so repeats still play differently.
  const [civilianWord, undercoverWord] = rng() < 0.5 ? pair.words : [pair.words[1], pair.words[0]];
  const roles = shuffle<Role>(
    [
      ...Array<Role>(counts.undercover).fill('undercover'),
      ...Array<Role>(counts.mrWhite).fill('mrwhite'),
      ...Array<Role>(names.length - counts.undercover - counts.mrWhite).fill('civilian'),
    ],
    rng,
  );
  const players: Player[] = names.map((name, i) => ({
    name,
    role: roles[i],
    word: roles[i] === 'civilian' ? civilianWord : roles[i] === 'undercover' ? undercoverWord : null,
    alive: true,
  }));

  return {
    players,
    civilianWord,
    undercoverWord,
    categoryName: pair.categoryName,
    round: 1,
    speakingOrder: speakingOrder(players, rng),
    revealIndex: 0,
    lastEliminated: null,
    runoff: null,
    spared: null,
    mrWhiteGuess: null,
    winner: null,
  };
}
