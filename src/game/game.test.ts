import { describe, expect, it } from 'vitest';
import { isCorrectGuess } from './guess';
import type { Rng } from './random';
import {
  awaitingMrWhiteGuess,
  ballot,
  candidates,
  checkWinner,
  countVotes,
  eliminate,
  nextRound,
  speakingOrder,
  submitMrWhiteGuess,
  tieVote,
  voters,
  winningPlayers,
} from './rules';
import { createGame, MAX_PLAYERS, validateRoles, type WordPair } from './setup';
import type { Game, Player, Role } from './types';
import { categories, pairKey, pickPair, type Category } from './words';

function seeded(seed: number): Rng {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const names = (n: number) => Array.from({ length: n }, (_, i) => `P${i + 1}`);
const pair: WordPair = { words: ['Coffee', 'Tea'], categoryName: 'Drinks' };

function player(role: Role, alive = true): Player {
  return { name: role, role, word: null, alive };
}

function gameWith(roles: Role[]): Game {
  const players = roles.map((role, i) => ({
    name: `P${i + 1}`,
    role,
    word: role === 'civilian' ? 'Coffee' : role === 'undercover' ? 'Tea' : null,
    alive: true,
  }));
  return {
    players,
    civilianWord: 'Coffee',
    undercoverWord: 'Tea',
    categoryName: 'Drinks',
    round: 1,
    speakingOrder: speakingOrder(players),
    revealIndex: players.length,
    lastEliminated: null,
    runoff: null,
    spared: null,
    mrWhiteGuess: null,
    winner: null,
  };
}

describe('setup', () => {
  it('allows zero Undercover players when Mr. White is present', () => {
    for (let n = 3; n <= MAX_PLAYERS; n++) {
      expect(validateRoles(n, { undercover: 0, mrWhite: 1 }), `${n} players`).toBeNull();
    }
  });

  it('rejects setups that cannot be played', () => {
    expect(validateRoles(2, { undercover: 1, mrWhite: 0 })).toMatch(/at least 3/);
    expect(validateRoles(5, { undercover: 0, mrWhite: 0 })).toMatch(/at least one/);
    expect(validateRoles(4, { undercover: 1, mrWhite: 1 })).toMatch(/fewer than half/);
    expect(validateRoles(5, { undercover: 1, mrWhite: 1 })).toBeNull();
  });

  it('deals the right roles and words', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const game = createGame(names(8), { undercover: 2, mrWhite: 1 }, pair, seeded(seed));
      const count = (role: Role) => game.players.filter((p) => p.role === role).length;
      expect([count('civilian'), count('undercover'), count('mrwhite')]).toEqual([5, 2, 1]);
      expect(new Set([game.civilianWord, game.undercoverWord])).toEqual(new Set(['Coffee', 'Tea']));
      for (const p of game.players) {
        const expected = { civilian: game.civilianWord, undercover: game.undercoverWord, mrwhite: null }[p.role];
        expect(p.word).toBe(expected);
      }
      expect(game.players.map((p) => p.name)).toEqual(names(8));
    }
  });

  it('deals no Undercover cards when the count is zero', () => {
    const game = createGame(names(5), { undercover: 0, mrWhite: 1 }, pair, seeded(42));
    expect(game.players.filter((p) => p.role === 'undercover')).toHaveLength(0);
    expect(game.players.filter((p) => p.role === 'mrwhite')).toHaveLength(1);
    expect(game.players.filter((p) => p.role === 'civilian')).toHaveLength(4);
  });

  it('gives either word of the pair to the Civilians', () => {
    const civilianWords = new Set(
      Array.from({ length: 40 }, (_, seed) => createGame(names(5), { undercover: 1, mrWhite: 0 }, pair, seeded(seed)).civilianWord),
    );
    expect(civilianWords).toEqual(new Set(['Coffee', 'Tea']));
  });
});

describe('speaking order', () => {
  it('never starts with Mr. White and keeps seating order', () => {
    const players = [player('mrwhite'), player('civilian'), player('civilian', false), player('undercover'), player('civilian')];
    for (let seed = 1; seed <= 50; seed++) {
      const order = speakingOrder(players, seeded(seed));
      expect(players[order[0]].role).not.toBe('mrwhite');
      expect([...order].sort()).toEqual([0, 1, 3, 4]);
      const rotated = [0, 1, 3, 4, 0, 1, 3, 4];
      const at = rotated.indexOf(order[0]);
      expect(order).toEqual(rotated.slice(at, at + 4));
    }
  });
});

describe('winning', () => {
  it('Civilians win when every impostor is out', () => {
    expect(checkWinner([player('civilian'), player('civilian'), player('undercover', false), player('mrwhite', false)])).toBe('civilians');
  });

  it('impostors win when only one Civilian is left', () => {
    expect(checkWinner([player('civilian'), player('civilian', false), player('undercover')])).toBe('impostors');
    expect(checkWinner([player('civilian'), player('civilian', false), player('mrwhite')])).toBe('impostors');
  });

  it('keeps going otherwise', () => {
    expect(checkWinner([player('civilian'), player('civilian'), player('undercover')])).toBeNull();
  });

  it('waits for Mr. White to guess before ending the game', () => {
    let game = eliminate(gameWith(['civilian', 'civilian', 'civilian', 'mrwhite']), 3);
    expect(game.winner).toBeNull();
    expect(awaitingMrWhiteGuess(game)).toBe(true);
    game = submitMrWhiteGuess(game, 'Juice');
    expect(game.winner).toBe('civilians');
  });

  it('Mr. White wins with a correct guess', () => {
    let game = eliminate(gameWith(['civilian', 'civilian', 'civilian', 'undercover', 'mrwhite']), 4);
    game = submitMrWhiteGuess(game, ' coffee ');
    expect(game.winner).toBe('mrwhite');
    expect(winningPlayers(game)).toEqual([4]);
  });

  it('a wrong guess lets the game continue', () => {
    let game = eliminate(gameWith(['civilian', 'civilian', 'civilian', 'undercover', 'mrwhite']), 4);
    game = submitMrWhiteGuess(game, 'Milk');
    expect(game.winner).toBeNull();
    game = nextRound(game);
    expect(game.round).toBe(2);
    expect(game.speakingOrder).toEqual(expect.not.arrayContaining([4]));
    expect(game.lastEliminated).toBeNull();
  });

  it('cannot eliminate someone who is already out', () => {
    const game = eliminate(gameWith(['civilian', 'civilian', 'civilian', 'civilian', 'undercover']), 0);
    expect(() => eliminate(game, 0)).toThrow();
  });
});

describe('tie votes', () => {
  const roles: Role[] = ['civilian', 'civilian', 'civilian', 'undercover', 'mrwhite'];

  it('sends the tied players to a revote', () => {
    const game = tieVote(gameWith(roles), [3, 0, 3]);
    expect(game.runoff).toEqual([0, 3]);
    expect(game.players.every((p) => p.alive)).toBe(true);
  });

  it('only lets the revote eliminate a tied player', () => {
    const game = tieVote(gameWith(roles), [0, 3]);
    expect(() => eliminate(game, 1)).toThrow();
    const after = eliminate(game, 3);
    expect(after.players[3].alive).toBe(false);
    expect(after.runoff).toBeNull();
  });

  it('spares everyone when the revote is level again', () => {
    let game = tieVote(gameWith(roles), [0, 1, 3]);
    game = tieVote(game, [1, 3]);
    expect(game.runoff).toBeNull();
    expect(game.spared).toEqual([1, 3]);
    expect(game.players.every((p) => p.alive)).toBe(true);
    expect(() => eliminate(game, 0)).toThrow();
    game = nextRound(game);
    expect(game.spared).toBeNull();
    expect(game.round).toBe(2);
  });

  it('rejects ties that make no sense', () => {
    const game = gameWith(roles);
    expect(() => tieVote(game, [0])).toThrow();
    expect(() => tieVote(eliminate(game, 0), [0, 1])).toThrow();
    expect(() => tieVote(tieVote(game, [0, 1]), [1, 2])).toThrow();
  });
});

describe('secret vote', () => {
  const roles: Role[] = ['civilian', 'civilian', 'civilian', 'undercover', 'mrwhite'];

  it('lets everyone still in vote, but never for themselves', () => {
    const game = eliminate(gameWith(roles), 1);
    expect(voters(game)).toEqual([0, 2, 3, 4]);
    expect(candidates(game, 3)).toEqual([0, 2, 4]);
  });

  it('limits a revote to the tied players, while everyone still votes', () => {
    const game = tieVote(gameWith(roles), [0, 3]);
    expect(ballot(game)).toEqual([0, 3]);
    expect(voters(game)).toEqual([0, 1, 2, 3, 4]);
    expect(candidates(game, 1)).toEqual([0, 3]);
    expect(candidates(game, 3)).toEqual([0]);
  });

  it('counts votes, most first, and finds the leader', () => {
    expect(countVotes([3, 4, 3, 0, 3])).toEqual({
      counts: [
        { player: 3, votes: 3 },
        { player: 0, votes: 1 },
        { player: 4, votes: 1 },
      ],
      leaders: [3],
    });
  });

  it('reports everyone level on the top count as leaders', () => {
    expect(countVotes([4, 0, 0, 4, 2]).leaders).toEqual([0, 4]);
    expect(countVotes([]).leaders).toEqual([]);
  });
});

describe("Mr. White's guess", () => {
  it('forgives case, spaces, punctuation and plurals', () => {
    expect(isCorrectGuess('ICE CREAM', 'Ice Cream', 'Kulfi')).toBe(true);
    expect(isCorrectGuess('icecream', 'Ice Cream', 'Kulfi')).toBe(true);
    expect(isCorrectGuess('grape', 'Grapes', 'Blueberries')).toBe(true);
    expect(isCorrectGuess('spiderman', 'Spider-Man', 'Iron Man')).toBe(true);
  });

  it('forgives small typos in longer words only', () => {
    expect(isCorrectGuess('Elephent', 'Elephant', 'Rhino')).toBe(true);
    expect(isCorrectGuess('Elefant', 'Elephant', 'Rhino')).toBe(false);
    expect(isCorrectGuess('Bat', 'Cat', 'Dog')).toBe(false);
  });

  it('rejects the Undercover word even when it is close', () => {
    expect(isCorrectGuess('T-Shirt', 'Shirt', 'T-Shirt')).toBe(false);
    expect(isCorrectGuess('Shirt', 'Shirt', 'T-Shirt')).toBe(true);
  });

  it('rejects empty and wrong guesses', () => {
    expect(isCorrectGuess('   ', 'Coffee', 'Tea')).toBe(false);
    expect(isCorrectGuess('Tea', 'Coffee', 'Tea')).toBe(false);
  });
});

describe('word pairs', () => {
  it('has over 1000 unique, well-formed pairs', () => {
    const all = categories.flatMap((c) => c.pairs);
    expect(all.length).toBeGreaterThanOrEqual(1000);
    expect(new Set(all.map(pairKey)).size).toBe(all.length);
    for (const [a, b] of all) {
      expect(a.trim()).not.toBe('');
      expect(a.toLowerCase()).not.toBe(b.toLowerCase());
    }
  });

  it('every pair is still distinguishable when Mr. White guesses the other word', () => {
    for (const [a, b] of categories.flatMap((c) => c.pairs)) {
      expect(isCorrectGuess(a, a, b), `${a} / ${b}`).toBe(true);
      expect(isCorrectGuess(b, a, b), `${a} / ${b}`).toBe(false);
    }
  });

  it('does not repeat a pair until the categories run out', () => {
    const tiny: Category[] = [{ id: 'x', name: 'X', emoji: '❓', pairs: [['A', 'B'], ['C', 'D'], ['E', 'F']] }];
    const rng = seeded(7);
    let used: string[] = ['other|pair'];
    const seen: string[] = [];
    for (let i = 0; i < 3; i++) {
      const pick = pickPair(['x'], used, rng, tiny);
      seen.push(pairKey(pick.pair.words));
      used = pick.used;
    }
    expect(new Set(seen).size).toBe(3);
    const fourth = pickPair(['x'], used, rng, tiny);
    expect(fourth.used).toContain('other|pair');
    expect(fourth.used.filter((k) => k !== 'other|pair')).toHaveLength(1);
  });

  it('only picks from the chosen categories', () => {
    for (let seed = 0; seed < 20; seed++) {
      expect(pickPair(['brands'], [], seeded(seed)).pair.categoryName).toBe('Brands');
    }
    expect(() => pickPair([], [])).toThrow();
  });
});
