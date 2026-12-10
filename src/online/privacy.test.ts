import { describe, expect, it } from 'vitest';
import { applyCommand, publicFor } from '../../api/room';
import { createGame } from '../game/setup';

describe('online room privacy', () => {
  it('does not expose words or hidden roles in the public snapshot during play', () => {
    const players = [
      { uid: 'a', name: 'A' },
      { uid: 'b', name: 'B' },
      { uid: 'c', name: 'C' },
      { uid: 'd', name: 'D' },
      { uid: 'e', name: 'E' },
    ];
    const game = createGame(players.map((player) => player.name), { undercover: 1, mrWhite: 1 }, {
      categoryName: 'Drinks',
      words: ['Coffee', 'Tea'],
    }, () => 0.2);
    const snapshot = publicFor('ABC123', {
      hostUid: 'a',
      phase: 'clue',
      players,
      game,
      ready: Object.fromEntries(players.map((player) => [player.uid, true])),
      votes: {},
      speakerPosition: 0,
      createdAt: Date.now(),
    });
    const publicJson = JSON.stringify(snapshot);

    expect(publicJson).not.toContain('Coffee');
    expect(publicJson).not.toContain('Tea');
    expect(publicJson).not.toContain('civilianWord');
    expect(publicJson).not.toContain('undercoverWord');
    expect(publicJson).not.toContain('"role"');
  });

  it('advances a saved room after Firebase removes empty collections', () => {
    const players = ['a', 'b', 'c'].map((uid) => ({ uid, name: uid.toUpperCase() }));
    const room = {
      server: {
        hostUid: 'a', phase: 'lobby' as const, players, game: null,
        ready: {}, votes: {}, speakerPosition: 0, createdAt: Date.now(),
      },
      public: {} as ReturnType<typeof publicFor>,
      private: {},
      members: { a: true as const, b: true as const, c: true as const },
    };
    const fromDatabase = JSON.parse(JSON.stringify(room)) as typeof room;
    delete (fromDatabase.server as Partial<typeof room.server>).ready;
    delete (fromDatabase.server as Partial<typeof room.server>).votes;
    applyCommand(fromDatabase, 'ABC123', 'a', { phaseVersion: fromDatabase.public.phaseVersion ?? 0, action: 'start' });
    expect(fromDatabase.server.phase).toBe('reveal');
    for (const player of players) applyCommand(fromDatabase, 'ABC123', player.uid, { phaseVersion: fromDatabase.public.phaseVersion ?? 0, action: 'ready' });
    expect(fromDatabase.server.phase).toBe('clue');
    expect(fromDatabase.public.result).toBeNull();

    for (let turn = 0; turn < fromDatabase.public.speakingOrder.length; turn++) {
      applyCommand(fromDatabase, 'ABC123', 'a', { phaseVersion: fromDatabase.public.phaseVersion ?? 0, action: 'advance' });
    }
    expect(fromDatabase.server.phase).toBe('discussion');
    applyCommand(fromDatabase, 'ABC123', 'a', { phaseVersion: fromDatabase.public.phaseVersion ?? 0, action: 'advance' });
    expect(fromDatabase.server.phase).toBe('vote');
    applyCommand(fromDatabase, 'ABC123', 'a', { phaseVersion: fromDatabase.public.phaseVersion ?? 0, action: 'vote', targetUid: 'b' });
    applyCommand(fromDatabase, 'ABC123', 'a', { phaseVersion: fromDatabase.public.phaseVersion ?? 0, action: 'closeVote' });
    expect(['eliminated', 'guess', 'results']).toContain(fromDatabase.server.phase);
    expect(fromDatabase.public.votesCast).toBe(0);
  });
});
