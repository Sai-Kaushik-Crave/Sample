import { getApps, initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getDatabase } from 'firebase-admin/database';
import { createGame, validateRoles, type RoleCounts } from '../src/game/setup.js';
import { awaitingMrWhiteGuess, candidates, countVotes, eliminate, nextRound, submitMrWhiteGuess, tieVote, voters } from '../src/game/rules.js';
import type { Game } from '../src/game/types';
import wordData from '../src/data/word_pairs.json' with { type: 'json' };
import type { OnlinePhase, OnlineResult, PrivateCard, PublicRoom, RevealedPlayer } from '../src/online/types';

interface RequestLike {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ResponseLike {
  status(code: number): ResponseLike;
  json(body: unknown): void;
  setHeader(name: string, value: string): void;
}

interface Seat {
  uid: string;
  name: string;
}

interface ServerRoom {
  hostUid: string;
  phase: OnlinePhase;
  players: Seat[];
  game: Game | null;
  ready: Record<string, true>;
  votes: Record<string, number>;
  speakerPosition: number;
  createdAt: number;
  phaseVersion?: number;
  roleCounts?: RoleCounts;
  endedBy?: Seat | null;
}

interface RoomRecord {
  server: ServerRoom;
  public: PublicRoom;
  private: Record<string, PrivateCard>;
  members: Record<string, true>;
}

interface Command {
  action?: string;
  code?: string;
  name?: string;
  targetUid?: string;
  guess?: string;
  phaseVersion?: number;
  roleCounts?: RoleCounts;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function admin() {
  if (!getApps().length) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
    const databaseURL = process.env.FIREBASE_DATABASE_URL;
    if (!projectId || !clientEmail || !privateKey || !databaseURL) throw new Error('Online room service is not configured.');
    initializeApp({ credential: cert({ projectId, clientEmail, privateKey }), databaseURL });
  }
  return { auth: getAuth(), database: getDatabase() };
}

function cleanCode(value: unknown): string {
  return String(value ?? '').replace(/[^a-z0-9]/gi, '').toUpperCase();
}

function cleanName(value: unknown): string {
  return String(value ?? '').trim().replace(/\s+/g, ' ').slice(0, 16);
}

function randomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return code;
}

function resultFor(server: ServerRoom): OnlineResult | null {
  const game = server.game;
  if (!game?.winner) return null;
  return {
    winner: game.winner,
    civilianWord: game.civilianWord,
    undercoverWord: game.undercoverWord,
    categoryName: game.categoryName,
    roles: server.players.map((seat, index) => ({ uid: seat.uid, name: seat.name, role: game.players[index].role })),
  };
}

function revealed(server: ServerRoom): RevealedPlayer | null {
  const index = server.game?.lastEliminated;
  if (index === null || index === undefined || !server.game) return null;
  return { uid: server.players[index].uid, name: server.players[index].name, role: server.game.players[index].role };
}

export function publicFor(code: string, server: ServerRoom): PublicRoom {
  const game = server.game;
  const alive = (index: number) => game?.players[index]?.alive ?? true;
  const aliveCount = server.players.filter((_, index) => alive(index)).length;
  return {
    code,
    phaseVersion: server.phaseVersion ?? 0,
    roleCounts: server.roleCounts ?? { undercover: 0, mrWhite: 1 },
    hostUid: server.hostUid,
    phase: server.phase,
    round: game?.round ?? 0,
    players: server.players.map((seat, index) => ({ ...seat, alive: alive(index) })),
    speakingOrder: game?.speakingOrder.map((index) => server.players[index].uid) ?? [],
    speakerPosition: server.speakerPosition,
    readyCount: Object.keys(server.ready).length,
    readyUids: Object.keys(server.ready),
    votesCast: Object.keys(server.votes).length,
    votedUids: Object.keys(server.votes),
    eligibleVoters: game ? voters(game).length : aliveCount,
    runoff: game?.runoff?.map((index) => server.players[index].uid) ?? null,
    spared: game?.spared?.map((index) => server.players[index].uid) ?? null,
    lastEliminated: revealed(server),
    result: resultFor(server),
    endedBy: server.endedBy ?? null,
    updatedAt: Date.now(),
  };
}

function refresh(code: string, room: RoomRecord): RoomRecord {
  room.public = publicFor(code, room.server);
  return room;
}

function requireHost(server: ServerRoom, uid: string) {
  if (server.hostUid !== uid) throw new Error('Only the host can do that.');
}

function seatIndex(server: ServerRoom, uid: string): number {
  const index = server.players.findIndex((seat) => seat.uid === uid);
  if (index < 0) throw new Error('You are not seated in this room.');
  return index;
}

function pickWords() {
  const categories = wordData.categories;
  const category = categories[Math.floor(Math.random() * categories.length)];
  const words = category.pairs[Math.floor(Math.random() * category.pairs.length)] as [string, string];
  return { categoryName: category.name, words };
}

function finishBallot(server: ServerRoom) {
  const game = server.game!;
  const { leaders } = countVotes(Object.values(server.votes));
  server.votes = {};
  if (leaders.length > 1) {
    server.game = tieVote(game, leaders);
    server.phase = server.game.spared ? 'stalemate' : 'vote';
    return;
  }
  server.game = eliminate(game, leaders[0]);
  if (awaitingMrWhiteGuess(server.game)) server.phase = 'guess';
  else server.phase = server.game.winner ? 'results' : 'eliminated';
}

export function applyCommand(room: RoomRecord, code: string, uid: string, command: Command) {
  const server = room.server;
  // Realtime Database omits empty objects when it serializes a room.
  server.ready ??= {};
  server.votes ??= {};
  // Firebase removes null-valued fields; restore the game model's sentinels.
  if (server.game) {
    server.game.lastEliminated ??= null;
    server.game.runoff ??= null;
    server.game.spared ??= null;
    server.game.mrWhiteGuess ??= null;
    server.game.winner ??= null;
    for (const player of server.game.players) player.word ??= null;
  }
  const index = seatIndex(server, uid);
  if (command.phaseVersion !== (server.phaseVersion ?? 0)) throw new Error('The room has moved on. Please try again.');
  const before = JSON.stringify([server.phase, server.speakerPosition, server.game?.round, server.game?.runoff]);
  switch (command.action) {
    case 'endGame': {
      if (!server.game || ['lobby', 'results', 'ended'].includes(server.phase)) throw new Error('There is no active game to end.');
      server.endedBy = { ...server.players[index] };
      server.phase = 'ended';
      server.game = null;
      server.ready = {};
      server.votes = {};
      server.speakerPosition = 0;
      room.private = {};
      break;
    }
    case 'settings': {
      requireHost(server, uid);
      if (!['lobby', 'results', 'ended'].includes(server.phase)) throw new Error('Settings cannot change during a game.');
      const counts = command.roleCounts;
      if (!counts || !Number.isInteger(counts.undercover) || !Number.isInteger(counts.mrWhite) || counts.undercover < 0 || counts.mrWhite < 0 || counts.undercover + counts.mrWhite > 9) throw new Error('Choose valid whole-number role counts.');
      server.roleCounts = { undercover: counts.undercover, mrWhite: counts.mrWhite };
      server.phaseVersion = (server.phaseVersion ?? 0) + 1;
      break;
    }
    case 'ready': {
      if (server.phase !== 'reveal') throw new Error('Cards are not being revealed now.');
      server.ready[uid] = true;
      if (Object.keys(server.ready).length === server.players.length) server.phase = 'clue';
      break;
    }
    case 'start': {
      requireHost(server, uid);
      if (!['lobby', 'results', 'ended'].includes(server.phase)) throw new Error('This game has already started.');
      if (server.players.length < 3) throw new Error('At least three players are needed.');
      const counts = server.roleCounts ?? { undercover: 0, mrWhite: 1 };
      const problem = validateRoles(server.players.length, counts);
      if (problem) throw new Error(problem);
      const game = createGame(server.players.map((seat) => seat.name), counts, pickWords());
      server.game = game;
      server.endedBy = null;
      server.phase = 'reveal';
      server.ready = {};
      server.votes = {};
      server.speakerPosition = 0;
      room.private = Object.fromEntries(server.players.map((seat, player) => [seat.uid, { isMrWhite: game.players[player].role === 'mrwhite', word: game.players[player].word }]));
      break;
    }
    case 'advance': {
      requireHost(server, uid);
      if (server.phase === 'clue') {
        if (server.speakerPosition + 1 < (server.game?.speakingOrder.length ?? 0)) server.speakerPosition += 1;
        else server.phase = 'discussion';
      } else if (server.phase === 'discussion') {
        server.phase = 'vote';
        server.votes = {};
      } else throw new Error('The round cannot advance from here.');
      break;
    }
    case 'vote': {
      if (server.phase !== 'vote' || !server.game) throw new Error('Voting is not open.');
      if (!voters(server.game).includes(index)) throw new Error('Only players still in the game can vote.');
      if (server.votes[uid] !== undefined) throw new Error('Your vote has already been cast.');
      const target = seatIndex(server, String(command.targetUid ?? ''));
      if (!candidates(server.game, index).includes(target)) throw new Error('That player is not on your ballot.');
      server.votes[uid] = target;
      if (Object.keys(server.votes).length === voters(server.game).length) finishBallot(server);
      break;
    }
    case 'closeVote': {
      requireHost(server, uid);
      if (server.phase !== 'vote' || !server.game) throw new Error('Voting is not open.');
      if (Object.keys(server.votes).length === 0) throw new Error('Wait for at least one vote.');
      finishBallot(server);
      break;
    }
    case 'guess': {
      if (server.phase !== 'guess' || !server.game || server.game.lastEliminated !== index) throw new Error('You cannot submit this guess.');
      const guess = String(command.guess ?? '').trim().slice(0, 60);
      if (!guess) throw new Error('Enter a guess first.');
      server.game = submitMrWhiteGuess(server.game, guess);
      server.phase = server.game.winner ? 'results' : 'eliminated';
      break;
    }
    case 'nextRound': {
      requireHost(server, uid);
      if (!server.game || !['eliminated', 'stalemate'].includes(server.phase)) throw new Error('The next round cannot start yet.');
      server.game = nextRound(server.game);
      server.phase = 'clue';
      server.speakerPosition = 0;
      server.votes = {};
      break;
    }
    default: throw new Error('Unknown room action.');
  }
  if (before !== JSON.stringify([server.phase, server.speakerPosition, server.game?.round, server.game?.runoff])) {
    server.phaseVersion = (server.phaseVersion ?? 0) + 1;
  }
  refresh(code, room);
}

async function userId(request: RequestLike): Promise<string> {
  const header = request.headers.authorization;
  const value = Array.isArray(header) ? header[0] : header;
  if (!value?.startsWith('Bearer ')) throw new Error('Sign in to enter a room.');
  return (await admin().auth.verifyIdToken(value.slice(7))).uid;
}

export default async function handler(request: RequestLike, response: ResponseLike) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') {
    response.status(405).json({ error: 'Method not allowed.' });
    return;
  }
  try {
    const uid = await userId(request);
    const command = (typeof request.body === 'string' ? JSON.parse(request.body) : request.body ?? {}) as Command;
    const { database } = admin();
    if (command.action === 'create') {
      const name = cleanName(command.name);
      if (!name) throw new Error('Enter your name.');
      for (let attempt = 0; attempt < 8; attempt++) {
        const code = randomCode();
        const server: ServerRoom = { hostUid: uid, phase: 'lobby', players: [{ uid, name }], game: null, ready: {}, votes: {}, speakerPosition: 0, createdAt: Date.now() };
        const room: RoomRecord = { server, public: publicFor(code, server), private: {}, members: { [uid]: true } };
        const result = await database.ref(`rooms/${code}`).transaction((current) => current === null ? room : undefined, undefined, false);
        if (result.committed) {
          response.status(200).json({ code });
          return;
        }
      }
      throw new Error('Could not reserve a room code. Try again.');
    }

    const code = cleanCode(command.code);
    if (code.length !== 6) throw new Error('Enter a valid six-character room code.');
    let commandError: Error | null = null;
    const roomRef = database.ref(`rooms/${code}`);
    if (!(await roomRef.get()).exists()) throw new Error('Room not found.');
    const result = await roomRef.transaction((current: RoomRecord | null) => {
      commandError = null;
      if (!current) {
        commandError = new Error('Room not found.');
        // The first transaction callback may see an empty local cache. Returning
        // null lets Firebase compare with the server and retry with current data.
        return null;
      }
      try {
        current.server.ready ??= {};
        current.server.votes ??= {};
        current.members ??= Object.fromEntries(current.server.players.map((seat) => [seat.uid, true]));
        if (command.action === 'join') {
          const name = cleanName(command.name);
          if (!name) throw new Error('Enter your name.');
          const existing = current.server.players.find((seat) => seat.uid === uid);
          if (existing) {
            // Rejoining preserves the name associated with an ongoing game.
            if (current.server.phase === 'lobby') {
              if (current.server.players.some((seat) => seat.uid !== uid && seat.name.toLowerCase() === name.toLowerCase())) throw new Error('That name is already taken.');
              existing.name = name;
            }
          }
          else {
            if (current.server.phase !== 'lobby') throw new Error('This game has already started.');
            if (current.server.players.length >= 20) throw new Error('This room is full.');
            if (current.server.players.some((seat) => seat.name.toLowerCase() === name.toLowerCase())) throw new Error('That name is already taken.');
            current.server.players.push({ uid, name });
            current.members[uid] = true;
          }
          return refresh(code, current);
        }
        applyCommand(current, code, uid, command);
        return current;
      } catch (cause) {
        commandError = cause instanceof Error ? cause : new Error('The room could not be updated.');
        return;
      }
    }, undefined, false);
    if (commandError) throw commandError;
    if (!result.committed) throw new Error('The room changed. Please try again.');
    response.status(200).json({ code });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : 'Room request failed.';
    response.status(message.includes('not found') ? 404 : 400).json({ error: message });
  }
}
