import { describe, expect, it } from 'vitest';
import { applyCommand, publicFor } from '../../api/room';

type Room = Parameters<typeof applyCommand>[0];
function room(): Room {
  const server: Room['server'] = {
    hostUid: 'a', phase: 'lobby', players: ['a', 'b', 'c', 'd', 'e'].map((uid) => ({ uid, name: uid })),
    game: null, ready: {}, votes: {}, speakerPosition: 0, createdAt: Date.now(),
  };
  return { server, public: publicFor('ABC123', server), private: {}, members: { a: true, b: true, c: true, d: true, e: true } };
}
function act(r: Room, uid: string, action: string, extra: object = {}) {
  applyCommand(r, 'ABC123', uid, { action, phaseVersion: r.public.phaseVersion, ...extra });
}
function start(r: Room) {
  act(r, 'a', 'start');
  for (const player of r.server.players) act(r, player.uid, 'ready');
}

describe('authoritative online commands', () => {
  it('uses the host counts and sends no hidden role in any private card', () => {
    const r = room();
    act(r, 'a', 'settings', { roleCounts: { undercover: 0, mrWhite: 2 } });
    act(r, 'a', 'start');
    expect(r.server.game!.players.filter((p) => p.role === 'undercover')).toHaveLength(0);
    expect(r.server.game!.players.filter((p) => p.role === 'mrwhite')).toHaveLength(2);
    for (const card of Object.values(r.private)) expect(Object.keys(card).sort()).toEqual(['isMrWhite', 'word']);
    const persisted = Object.fromEntries(Object.entries(r.private).map(([uid, card]) => [uid, Object.fromEntries(Object.entries(card).filter(([, value]) => value !== null))]));
    expect(Object.values(persisted).filter((card) => card.isMrWhite)).toHaveLength(2);
    expect(Object.values(persisted).every((card) => Object.keys(card).length > 0)).toBe(true);
  });
  it('restricts settings to the host and validates counts before dealing', () => {
    const r = room();
    expect(() => act(r, 'b', 'settings', { roleCounts: { undercover: 1, mrWhite: 0 } })).toThrow('host');
    expect(() => act(r, 'a', 'settings', { roleCounts: { undercover: 0.5, mrWhite: 0 } })).toThrow('whole-number');
    act(r, 'a', 'settings', { roleCounts: { undercover: 0, mrWhite: 0 } });
    expect(() => act(r, 'a', 'start')).toThrow('at least one');
    act(r, 'a', 'settings', { roleCounts: { undercover: 2, mrWhite: 1 } });
    expect(() => act(r, 'a', 'start')).toThrow('Too many');
  });
  it('rejects a repeated next-player action instead of skipping a turn', () => {
    const r = room(); start(r);
    const phaseVersion = r.public.phaseVersion;
    act(r, 'a', 'advance');
    expect(() => act(r, 'a', 'advance', { phaseVersion })).toThrow('moved on');
    expect(r.server.speakerPosition).toBe(1);
  });
  it('allows simultaneous votes but rejects eliminated voters and duplicates', () => {
    const r = room(); start(r);
    r.server.game!.players[4].alive = false;
    r.server.phase = 'vote';
    expect(() => act(r, 'e', 'vote', { targetUid: 'a' })).toThrow('still in');
    const phaseVersion = r.public.phaseVersion;
    act(r, 'a', 'vote', { targetUid: 'b', phaseVersion });
    act(r, 'b', 'vote', { targetUid: 'a', phaseVersion });
    expect(() => act(r, 'a', 'vote', { targetUid: 'c', phaseVersion })).toThrow('already');
    expect(r.public.votesCast).toBe(2);
  });
  it('rejects an old ballot submission after a tied vote opens a revote', () => {
    const r = room(); start(r); r.server.phase = 'vote';
    const phaseVersion = r.public.phaseVersion;
    act(r, 'a', 'vote', { targetUid: 'b' });
    act(r, 'b', 'vote', { targetUid: 'a' });
    act(r, 'a', 'closeVote');
    expect(r.server.phase).toBe('vote');
    expect(r.public.runoff).toEqual(['a', 'b']);
    expect(() => act(r, 'c', 'vote', { targetUid: 'a', phaseVersion })).toThrow('moved on');
  });
});


describe('ending an online game', () => {
  it('lets a non-host end play and publishes their verified name', () => {
    const r = room(); start(r);
    act(r, 'b', 'endGame');
    expect(r.public.phase).toBe('ended');
    expect(r.public.endedBy).toEqual({ uid: 'b', name: 'b' });
    expect(r.public.result).toBeNull();
    expect(r.server.game).toBeNull();
    expect(r.private).toEqual({});
    expect(r.public.players).toHaveLength(5);
    expect(r.server.ready).toEqual({});
    expect(r.server.votes).toEqual({});
  });
  it('preserves who ended it when a second player submits an old action', () => {
    const r = room(); start(r);
    const phaseVersion = r.public.phaseVersion;
    act(r, 'b', 'endGame');
    expect(() => act(r, 'c', 'endGame', { phaseVersion })).toThrow('moved on');
    expect(r.public.endedBy?.uid).toBe('b');
  });
  it('lets only the host start a fresh game with the existing players', () => {
    const r = room(); start(r); act(r, 'c', 'endGame');
    expect(() => act(r, 'b', 'start')).toThrow('host');
    act(r, 'a', 'settings', { roleCounts: { undercover: 1, mrWhite: 0 } });
    act(r, 'a', 'start');
    expect(r.public.phase).toBe('reveal');
    expect(r.public.endedBy).toBeNull();
    expect(r.public.readyCount).toBe(0);
    expect(r.public.players.every((p) => p.alive)).toBe(true);
    expect(Object.keys(r.private)).toHaveLength(5);
  });
  it('rejects outsiders and rejects ending a lobby', () => {
    const r = room();
    expect(() => act(r, 'a', 'endGame')).toThrow('no active game');
    start(r);
    expect(() => act(r, 'outsider', 'endGame')).toThrow('not seated');
  });
});


it('restores null game fields removed by Firebase before a final guess', () => {
  let r = room();
  start(r);
  const white = r.server.game!.players.findIndex((p) => p.role === 'mrwhite');
  const uid = r.server.players[white].uid;
  r.server.game!.players[white].alive = false;
  r.server.game!.lastEliminated = white;
  r.server.phase = 'guess';
  const word = r.server.game!.civilianWord;
  r = JSON.parse(JSON.stringify(r, (_key, value) => value === null ? undefined : value));
  act(r, uid, 'guess', { guess: word });
  expect(r.public.phase).toBe('results');
  expect(r.public.result?.winner).toBe('mrwhite');
});
