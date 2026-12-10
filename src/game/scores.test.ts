import { describe, expect, it } from 'vitest';
import { eliminate, submitMrWhiteGuess } from './rules';
import { EMPTY_SESSION, gamePoints, mvp, ranked, recordGame } from './scores';
import type { Game, Role } from './types';

function gameWith(names: string[], roles: Role[]): Game {
  const players = roles.map((role, i) => ({
    name: names[i],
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
    speakingOrder: players.map((_, i) => i),
    revealIndex: players.length,
    lastEliminated: null,
    runoff: null,
    spared: null,
    mrWhiteGuess: null,
    winner: null,
  };
}

const names = ['Riya', 'Arjun', 'Meera', 'Kabir', 'Sana'];
const roles: Role[] = ['civilian', 'civilian', 'civilian', 'undercover', 'mrwhite'];

/** Civilians vote out the Undercover, then Mr. White (who guesses wrong). */
const civiliansWin = () => submitMrWhiteGuess(eliminate(eliminate(gameWith(names, roles), 3), 4), 'Milk');
/** Two Civilians go, leaving the impostors with a single Civilian. */
const impostorsWin = () => eliminate(eliminate(gameWith(names, roles), 0), 1);
/** Mr. White is caught first but names the word. */
const mrWhiteGuesses = () => submitMrWhiteGuess(eliminate(gameWith(names, roles), 4), 'coffee');

describe('scores', () => {
  it('gives each winner the points for their role', () => {
    expect(gamePoints(civiliansWin())).toEqual([2, 2, 2, 0, 0]);
    expect(gamePoints(impostorsWin())).toEqual([0, 0, 0, 10, 6]);
    expect(gamePoints(mrWhiteGuesses())).toEqual([0, 0, 0, 0, 6]);
  });

  it('adds games up across the session, matching names regardless of case', () => {
    let session = recordGame(EMPTY_SESSION, civiliansWin());
    const later = gameWith(['riya', 'Arjun', 'Meera', 'Kabir', 'Dev'], roles);
    session = recordGame(session, eliminate(eliminate(later, 0), 1));
    expect(session.games).toBe(2);
    expect(session.standings.find((s) => s.name === 'riya')).toEqual({ name: 'riya', points: 2, wins: 1, games: 2 });
    expect(session.standings.find((s) => s.name === 'Kabir')).toEqual({ name: 'Kabir', points: 10, wins: 1, games: 2 });
    expect(session.standings.find((s) => s.name === 'Dev')).toEqual({ name: 'Dev', points: 6, wins: 1, games: 1 });
    expect(session.standings).toHaveLength(6);
  });

  it('refuses a game that is still going', () => {
    expect(() => recordGame(EMPTY_SESSION, gameWith(names, roles))).toThrow();
  });

  it('ranks by points, then wins, sharing ranks on a tie', () => {
    const session = recordGame(EMPTY_SESSION, civiliansWin());
    expect(ranked(session).map((s) => [s.name, s.rank])).toEqual([
      ['Arjun', 1],
      ['Meera', 1],
      ['Riya', 1],
      ['Kabir', 4],
      ['Sana', 4],
    ]);
  });

  it('names an MVP only when one player is alone at the top', () => {
    expect(mvp(EMPTY_SESSION)).toBeNull();
    let session = recordGame(EMPTY_SESSION, civiliansWin());
    expect(mvp(session)).toBeNull();
    session = recordGame(session, impostorsWin());
    expect(mvp(session)?.name).toBe('Kabir');
  });
});
