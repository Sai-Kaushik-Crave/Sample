export type Role = 'civilian' | 'undercover' | 'mrwhite';

export type Winner = 'civilians' | 'impostors' | 'mrwhite';

export interface Player {
  name: string;
  role: Role;
  /** Mr. White has no word. */
  word: string | null;
  alive: boolean;
}

export interface Game {
  /** In seating order: the phone is passed around in this order. */
  players: Player[];
  civilianWord: string;
  undercoverWord: string;
  categoryName: string;
  round: number;
  /** Player indexes, in the order they give clues this round. */
  speakingOrder: number[];
  /** Index of the next player who still has to see their word. */
  revealIndex: number;
  lastEliminated: number | null;
  /** Players level in this round's vote, who face a revote. Null when no revote is under way. */
  runoff: number[] | null;
  /** Players still level after the revote: nobody was eliminated this round. */
  spared: number[] | null;
  /** Mr. White's guess after being eliminated, once made. */
  mrWhiteGuess: string | null;
  winner: Winner | null;
}

export const ROLE_LABELS: Record<Role, string> = {
  civilian: 'Civilian',
  undercover: 'Undercover',
  mrwhite: 'Mr. White',
};
