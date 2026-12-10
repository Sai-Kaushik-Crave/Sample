import { winningPlayers } from './rules';
import type { Game, Role } from './types';

/** Points each winner scores, by their role. */
export const POINTS: Record<Role, number> = { civilian: 2, undercover: 10, mrwhite: 6 };

/** One player's running total for the session (the night's games). */
export interface Standing {
  name: string;
  points: number;
  wins: number;
  games: number;
}

export interface Session {
  games: number;
  standings: Standing[];
}

export const EMPTY_SESSION: Session = { games: 0, standings: [] };

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Points each player scored in a finished game, by seat (0 for the losing side). */
export function gamePoints(game: Game): number[] {
  const winners = new Set(winningPlayers(game));
  return game.players.map((player, i) => (winners.has(i) ? POINTS[player.role] : 0));
}

/** Adds a finished game to the session. Players are matched by name, ignoring case. */
export function recordGame(session: Session, game: Game): Session {
  if (!game.winner) throw new Error('Only a finished game can be scored.');
  const points = gamePoints(game);
  const standings = session.standings.map((s) => ({ ...s }));
  game.players.forEach((player, i) => {
    let standing = standings.find((s) => sameName(s.name, player.name));
    if (!standing) {
      standing = { name: player.name, points: 0, wins: 0, games: 0 };
      standings.push(standing);
    }
    standing.name = player.name;
    standing.points += points[i];
    standing.wins += points[i] > 0 ? 1 : 0;
    standing.games += 1;
  });
  return { games: session.games + 1, standings };
}

/** Most points first (then most wins), with equal players sharing a rank: 1, 1, 3. */
export function ranked(session: Session): (Standing & { rank: number })[] {
  const sorted = [...session.standings].sort(
    (a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name),
  );
  return sorted.map((standing) => {
    const ahead = sorted.findIndex((s) => s.points === standing.points && s.wins === standing.wins);
    return { ...standing, rank: ahead + 1 };
  });
}

/** The night's MVP: the one player alone at the top. Null while nobody has scored or the top is shared. */
export function mvp(session: Session): Standing | null {
  const [first, second] = ranked(session);
  if (!first || first.points === 0 || second?.rank === 1) return null;
  return first;
}
