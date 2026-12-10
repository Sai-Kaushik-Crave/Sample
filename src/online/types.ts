import type { RoleCounts } from '../game/setup';
import type { Role, Winner } from '../game/types';

export type OnlinePhase =
  | 'ended'
  | 'lobby'
  | 'reveal'
  | 'clue'
  | 'discussion'
  | 'vote'
  | 'stalemate'
  | 'eliminated'
  | 'guess'
  | 'results';

export interface OnlinePlayer {
  uid: string;
  name: string;
  alive: boolean;
}

export interface RevealedPlayer {
  uid: string;
  name: string;
  role: Role;
}

export interface OnlineResult {
  winner: Winner;
  civilianWord: string;
  undercoverWord: string;
  categoryName: string;
  roles: RevealedPlayer[];
}

export interface PublicRoom {
  code: string;
  phaseVersion: number;
  roleCounts: RoleCounts;
  hostUid: string;
  phase: OnlinePhase;
  round: number;
  players: OnlinePlayer[];
  speakingOrder: string[];
  speakerPosition: number;
  readyCount: number;
  readyUids: string[];
  votesCast: number;
  votedUids: string[];
  eligibleVoters: number;
  runoff: string[] | null;
  spared: string[] | null;
  lastEliminated: RevealedPlayer | null;
  result: OnlineResult | null;
  endedBy: { uid: string; name: string } | null;
  updatedAt: number;
}

export interface PrivateCard {
  isMrWhite: boolean;
  word: string | null;
}

export interface OnlineIdentity {
  code: string;
  name: string;
}
