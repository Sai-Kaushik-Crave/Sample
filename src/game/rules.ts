import { isCorrectGuess } from './guess.js';
import { pickOne, type Rng } from './random.js';
import type { Game, Player, Winner } from './types';

/** Alive players in seating order, starting from a random player who isn't Mr. White. */
export function speakingOrder(players: readonly Player[], rng: Rng = Math.random): number[] {
  const alive = players.flatMap((player, i) => (player.alive ? [i] : []));
  // Mr. White never opens: they have no word and no clues to copy yet.
  const starters = alive.filter((i) => players[i].role !== 'mrwhite');
  const start = starters.length > 0 ? pickOne(starters, rng) : alive[0];
  const at = alive.indexOf(start);
  return [...alive.slice(at), ...alive.slice(0, at)];
}

export function checkWinner(players: readonly Player[]): Winner | null {
  const alive = players.filter((player) => player.alive);
  const impostors = alive.filter((player) => player.role !== 'civilian').length;
  if (impostors === 0) return 'civilians';
  if (alive.length - impostors <= 1) return 'impostors';
  return null;
}

/** Who can be voted out right now: everyone still in, or only the tied players in a revote. */
export function ballot(game: Game): number[] {
  return game.players.flatMap((player, i) => (player.alive && (!game.runoff || game.runoff.includes(i)) ? [i] : []));
}

/** Who can vote: everyone still in the game, in seating order (the order the phone travels). */
export function voters(game: Game): number[] {
  return game.players.flatMap((player, i) => (player.alive ? [i] : []));
}

/** Who this voter may choose in a secret vote: the ballot, minus themselves. */
export function candidates(game: Game, voter: number): number[] {
  return ballot(game).filter((i) => i !== voter);
}

export interface VoteCount {
  player: number;
  votes: number;
}

/**
 * Tallies secret votes (one chosen player per vote). Counts come most votes first,
 * leaving out players nobody chose; `leaders` are everyone on the highest count.
 */
export function countVotes(votes: readonly number[]): { counts: VoteCount[]; leaders: number[] } {
  const byPlayer = new Map<number, number>();
  for (const player of votes) byPlayer.set(player, (byPlayer.get(player) ?? 0) + 1);
  const counts = [...byPlayer]
    .map(([player, n]) => ({ player, votes: n }))
    .sort((a, b) => b.votes - a.votes || a.player - b.player);
  const top = counts[0]?.votes ?? 0;
  return { counts, leaders: counts.filter((c) => c.votes === top).map((c) => c.player) };
}

export function eliminate(game: Game, index: number): Game {
  const player = game.players[index];
  if (!player?.alive || game.winner || game.spared || (game.runoff && !game.runoff.includes(index))) {
    throw new Error('That player cannot be eliminated.');
  }
  const players = game.players.map((p, i) => (i === index ? { ...p, alive: false } : p));
  // Mr. White gets a last guess before we decide whether the game is over.
  const winner = player.role === 'mrwhite' ? null : checkWinner(players);
  return { ...game, players, lastEliminated: index, runoff: null, mrWhiteGuess: null, winner };
}

/**
 * The vote ended level between these players. The first time, they face a revote
 * between themselves; if the revote is level again, nobody is eliminated this round.
 */
export function tieVote(game: Game, indexes: readonly number[]): Game {
  const tied = [...new Set(indexes)].sort((a, b) => a - b);
  if (game.winner || game.spared) throw new Error("This round's vote is already over.");
  if (tied.length < 2 || tied.some((i) => !game.players[i]?.alive)) {
    throw new Error('A tie needs at least two players who are still in the game.');
  }
  if (!game.runoff) return { ...game, runoff: tied };
  if (tied.some((i) => !game.runoff!.includes(i))) throw new Error('Only players in the revote can tie it.');
  return { ...game, runoff: null, spared: tied };
}

export function awaitingMrWhiteGuess(game: Game): boolean {
  return (
    game.lastEliminated !== null &&
    game.players[game.lastEliminated].role === 'mrwhite' &&
    game.mrWhiteGuess === null
  );
}

export function submitMrWhiteGuess(game: Game, guess: string): Game {
  if (!awaitingMrWhiteGuess(game)) throw new Error('No Mr. White guess is pending.');
  const winner = isCorrectGuess(guess, game.civilianWord, game.undercoverWord)
    ? 'mrwhite'
    : checkWinner(game.players);
  return { ...game, mrWhiteGuess: guess.trim(), winner };
}

export function nextRound(game: Game, rng: Rng = Math.random): Game {
  return {
    ...game,
    round: game.round + 1,
    speakingOrder: speakingOrder(game.players, rng),
    lastEliminated: null,
    runoff: null,
    spared: null,
    mrWhiteGuess: null,
  };
}

/** Indexes of the players who share in the win. */
export function winningPlayers(game: Game): number[] {
  return game.players.flatMap((player, i) => {
    if (game.winner === 'mrwhite') return i === game.lastEliminated ? [i] : [];
    if (game.winner === 'civilians') return player.role === 'civilian' ? [i] : [];
    if (game.winner === 'impostors') return player.role !== 'civilian' ? [i] : [];
    return [];
  });
}
