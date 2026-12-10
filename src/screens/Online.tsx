import { ConfirmDialog } from './ConfirmDialog';
import { validateRoles, type RoleCounts } from '../game/setup';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ROLE_LABELS } from '../game/types';
import { roomCommand } from '../online/api';
import { onlineConfigured } from '../online/firebase';
import type { OnlineIdentity, PublicRoom } from '../online/types';
import { useRoom } from '../online/useRoom';
import { load, save } from '../storage';
import { Avatar } from './Avatar';
import { Icon, ROLE_ICONS } from './Icon';
import { Layout } from './Layout';

const ONLINE_KEY = 'mrwhite.online.v1';

export function Online({ onBack }: { onBack: () => void }) {
  const [identity, setIdentity] = useState<OnlineIdentity | null>(() => load<OnlineIdentity | null>(ONLINE_KEY, null));

  function enter(next: OnlineIdentity) {
    save(ONLINE_KEY, next);
    setIdentity(next);
  }

  function leave() {
    save(ONLINE_KEY, null);
    setIdentity(null);
  }

  if (!onlineConfigured) {
    return (
      <Layout eyebrow="Online rooms" title="Almost ready" onBack={onBack}>
        <section className="panel online-unavailable">
          <Icon name="users" size={38} />
          <h2 className="panel-title large">Connect the room service</h2>
          <p className="panel-note">
            Pass &amp; Play is ready. Online rooms need the Firebase project values added to this deployment.
          </p>
        </section>
      </Layout>
    );
  }

  if (!identity) return <OnlineEntry onBack={onBack} onEnter={enter} />;
  return <OnlineRoom identity={identity} onLeave={leave} />;
}

function OnlineEntry({ onBack, onEnter }: { onBack: () => void; onEnter: (identity: OnlineIdentity) => void }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(action: 'create' | 'join', event: FormEvent) {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanCode = code.replace(/[^a-z0-9]/gi, '').toUpperCase();
    if (!cleanName || (action === 'join' && cleanCode.length !== 6)) return;
    setBusy(action);
    setError(null);
    try {
      const result = await roomCommand({ action, name: cleanName, code: action === 'join' ? cleanCode : undefined });
      onEnter({ code: result.code, name: cleanName });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not enter the room.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <Layout eyebrow="Play online" title="One room, many phones" subtitle="Each player joins from their own mobile." onBack={onBack}>
      <section className="panel online-entry-card">
        <label className="field">
          <span className="field-label">Your name</span>
          <input
            className="text-input"
            value={name}
            maxLength={16}
            autoComplete="name"
            placeholder="Enter your name"
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <form onSubmit={(event) => void submit('create', event)}>
          <button className="button primary" disabled={!name.trim() || busy !== null}>
            <Icon name="users" size={18} />
            {busy === 'create' ? 'Creating room…' : 'Create a room'}
          </button>
        </form>
      </section>

      <div className="online-divider"><span>or join a friend</span></div>

      <form className="panel online-entry-card" onSubmit={(event) => void submit('join', event)}>
        <label className="field">
          <span className="field-label">Room code</span>
          <input
            className="text-input room-code-input"
            value={code}
            maxLength={6}
            autoCapitalize="characters"
            autoComplete="off"
            placeholder="ABC123"
            onChange={(event) => setCode(event.target.value.replace(/[^a-z0-9]/gi, '').toUpperCase())}
          />
        </label>
        <button className="button" disabled={!name.trim() || code.length !== 6 || busy !== null}>
          {busy === 'join' ? 'Joining…' : 'Join room'}
          <Icon name="arrow" size={16} />
        </button>
      </form>
      {error && <p className="error center">{error}</p>}
    </Layout>
  );
}

function OnlineRoom({ identity, onLeave }: { identity: OnlineIdentity; onLeave: () => void }) {
  const { room, card, uid, error: roomError } = useRoom(identity.code);
  const [busy, setBusy] = useState(false);
  const [confirmingEnd, setConfirmingEnd] = useState(false);
  useEffect(() => { setConfirmingEnd(false); }, [room?.phaseVersion]);
  const [error, setError] = useState<string | null>(null);

  async function act(
    action: 'endGame' | 'settings' | 'ready' | 'start' | 'advance' | 'vote' | 'closeVote' | 'guess' | 'nextRound',
    extra: { targetUid?: string; guess?: string; roleCounts?: RoleCounts } = {},
  ) {
    setBusy(true);
    setError(null);
    try {
      await roomCommand({ action, code: identity.code, phaseVersion: room?.phaseVersion, ...extra });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The room could not be updated.');
    } finally {
      setBusy(false);
    }
  }

  if (roomError) {
    return (
      <Layout title="Room unavailable" onBack={onLeave}>
        <p className="error center">{roomError}</p>
      </Layout>
    );
  }
  if (!room || !uid) return <Layout title={`Room ${identity.code}`} onBack={onLeave}><p className="meta center">Connecting…</p></Layout>;

  const me = room.players.find((player) => player.uid === uid);
  if (!me) return <Layout title="Seat unavailable" onBack={onLeave}><p className="error center">You are no longer seated in this room.</p></Layout>;
  const isHost = room.hostUid === uid;
  const common = { room, uid, isHost, busy, act };
  let content: ReactNode;
  switch (room.phase) {
    case 'ended': content = <OnlineEnded {...common} />; break;
    case 'lobby': content = <Lobby {...common} />; break;
    case 'reveal': content = <OnlineReveal {...common} card={card} />; break;
    case 'clue': content = <OnlineClue {...common} />; break;
    case 'discussion': content = <OnlineDiscussion {...common} />; break;
    case 'vote': content = <OnlineVote {...common} />; break;
    case 'stalemate': content = <OnlineStalemate {...common} />; break;
    case 'eliminated': content = <OnlineEliminated {...common} />; break;
    case 'guess': content = <OnlineGuess {...common} />; break;
    case 'results': content = <OnlineResults {...common} />; break;
  }

  return (
    <>
      <button className="online-leave" onClick={onLeave} aria-label="Close online room screen">
        <Icon name="home" size={16} />
        Close
      </button>
      {content}
      {!['lobby', 'results', 'ended'].includes(room.phase) && <div className="game-end-control">
        <button className="button ghost slim" disabled={busy} onClick={() => setConfirmingEnd(true)}>End game</button>
      </div>}
      {confirmingEnd && !['lobby', 'results', 'ended'].includes(room.phase) && <ConfirmDialog
        title="End this game for everyone?"
        text="Everyone will see that you ended the game. The room and players will stay together for a new game."
        confirmLabel="End game" cancelLabel="Keep playing"
        onCancel={() => setConfirmingEnd(false)}
        onConfirm={() => { setConfirmingEnd(false); void act('endGame'); }}
      />}
      {error && <div className="online-error-toast" role="alert">{error}</div>}
    </>
  );
}

interface RoomViewProps {
  room: PublicRoom;
  uid: string;
  isHost: boolean;
  busy: boolean;
  act: (
    action: 'endGame' | 'settings' | 'ready' | 'start' | 'advance' | 'vote' | 'closeVote' | 'guess' | 'nextRound',
    extra?: { targetUid?: string; guess?: string; roleCounts?: RoleCounts },
  ) => Promise<void>;
}

function RoomHeader({ room }: { room: PublicRoom }) {
  return (
    <div className="online-room-banner">
      <span>Room</span>
      <strong>{room.code}</strong>
      <span>{room.players.length} players</span>
    </div>
  );
}

function PlayerGrid({ room }: { room: PublicRoom }) {
  return (
    <div className="online-player-grid">
      {room.players.map((player, index) => (
        <div className={player.alive ? 'online-player' : 'online-player out'} key={player.uid}>
          <Avatar name={player.name} index={index} size="sm" faded={!player.alive} />
          <span>{player.name}</span>
          {player.uid === room.hostUid && <small>Host</small>}
        </div>
      ))}
    </div>
  );
}

function Lobby({ room, isHost, busy, act }: RoomViewProps) {
  const enough = room.players.length >= 3;
  const problem = validateRoles(room.players.length, room.roleCounts);
  async function share() {
    const message = `Join my Mr. White room: ${room.code}\n${location.origin}`;
    if (navigator.share) await navigator.share({ title: 'Mr. White', text: message });
    else await navigator.clipboard.writeText(message);
  }
  return (
    <Layout
      eyebrow="Online lobby"
      title="Gather the table"
      footer={isHost ? (
        <button className="button primary" disabled={!!problem || busy} onClick={() => void act('start')}>
          <Icon name="cards" size={18} />
          {enough ? 'Deal the cards' : `Waiting for ${3 - room.players.length} more`}
        </button>
      ) : <p className="meta center">The host will start when everyone is here.</p>}
    >
      <RoomHeader room={room} />
      <button className="button" onClick={() => void share()}><Icon name="users" size={18} />Share room code</button>
      <OnlineRoles room={room} isHost={isHost} busy={busy} act={act} />
      <p className="panel-note center">Use your usual voice call, or play together in person.</p>
      <section className="panel"><div className="panel-head"><h2 className="panel-title">Players</h2><span className="panel-note">3–20</span></div><PlayerGrid room={room} /></section>
    </Layout>
  );
}

function OnlineRoles({ room, isHost, busy, act }: Pick<RoomViewProps, 'room' | 'isHost' | 'busy' | 'act'>) {
  const problem = validateRoles(room.players.length, room.roleCounts);
  return <section className="panel">
    <h2 className="panel-title">Secret roles</h2>
    {(['undercover', 'mrWhite'] as const).map((role) => <label className="field" key={role}>
      <span className="field-label">{role === 'undercover' ? 'Undercover' : 'Mr. White'}</span>
      <select className="text-input" value={room.roleCounts[role]} disabled={!isHost || busy} onChange={(event) => void act('settings', { roleCounts: { ...room.roleCounts, [role]: Number(event.target.value) } })}>
        {Array.from({ length: 10 }, (_, count) => <option key={count} value={count}>{count}</option>)}
      </select>
    </label>)}
    <p className="panel-note">{problem ?? `${room.players.length - room.roleCounts.undercover - room.roleCounts.mrWhite} Civilians · Settings chosen by the host`}</p>
  </section>;
}

function OnlineEnded({ room, isHost, busy, act }: RoomViewProps) {
  return <Layout eyebrow="Game ended" title="The table stays together" footer={isHost
    ? <button className="button primary" disabled={busy || !!validateRoles(room.players.length, room.roleCounts)} onClick={() => void act('start')}>Start a new game<Icon name="replay" size={18} /></button>
    : <p className="meta center">The host can start a new game.</p>}>
    <RoomHeader room={room} />
    <section className="panel online-stage" role="status">
      <Icon name="cards" size={38} />
      <h2 className="panel-title large">{room.endedBy?.name ?? 'A player'} ended the game.</h2>
      <p className="panel-note">No winner was recorded. Everyone is still in the room.</p>
    </section>
    <OnlineRoles room={room} isHost={isHost} busy={busy} act={act} />
    <PlayerGrid room={room} />
  </Layout>;
}

function OnlineReveal({ room, uid, card, busy, act }: RoomViewProps & { card: import('../online/types').PrivateCard | null }) {
  const [showing, setShowing] = useState(false);
  const ready = (room.readyUids ?? []).includes(uid);
  return (
    <Layout
      eyebrow={`Round ${room.round}`}
      title="Your secret card"
      subtitle="Everyone has their own private screen."
      footer={
        <button className="button primary" disabled={!card || ready || busy} onClick={() => void act('ready')}>
          {ready ? `Ready · ${room.readyCount}/${room.players.length}` : 'I have seen my card'}
        </button>
      }
    >
      <RoomHeader room={room} />
      <button
        className={showing ? 'flip-card flipped online-card' : 'flip-card online-card'}
        onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setShowing(true); }}
        onPointerUp={() => setShowing(false)}
        onPointerCancel={() => setShowing(false)}
        onBlur={() => setShowing(false)}
        onLostPointerCapture={() => setShowing(false)}
        onKeyDown={(event) => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); setShowing(true); } }}
        onKeyUp={(event) => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); setShowing(false); } }}
        onContextMenu={(event) => event.preventDefault()}
      >
        <span className="flip-inner">
          <span className="flip-face flip-front"><Icon name="eye" size={42} /><span className="card-prompt-text">Press and hold to reveal</span></span>
          <span className={card?.isMrWhite ? 'flip-face flip-back mrwhite' : 'flip-face flip-back'}>
            {card?.word ? <><span className="eyebrow dark">Your secret word</span><span className="secret-word">{card.word}</span></> : <><Icon name="hat" size={52} /><span className="secret-word">You are Mr. White</span><span className="card-note">Listen carefully and blend in.</span></>}
          </span>
        </span>
      </button>
      <p className="hint-line"><Icon name="lock" size={14} />Keep this screen private.</p>
    </Layout>
  );
}

function OnlineClue({ room, isHost, busy, act }: RoomViewProps) {
  const speakerUid = room.speakingOrder[room.speakerPosition];
  const speaker = room.players.find((player) => player.uid === speakerUid);
  return (
    <Layout
      eyebrow={`Round ${room.round}`}
      title="Give one clue"
      subtitle="One word only. Protect your secret."
      footer={isHost ? <button className="button primary" disabled={busy} onClick={() => void act('advance')}>{room.speakerPosition + 1 < room.speakingOrder.length ? 'Next player' : 'Open discussion'}<Icon name="arrow" size={16} /></button> : <p className="meta center">The host controls the round.</p>}
    >
      <RoomHeader room={room} />
      <section className="panel online-stage">
        <Icon name="chat" size={34} />
        <p className="eyebrow">Now speaking</p>
        <h2 className="online-speaker">{speaker?.name}</h2>
        <p className="panel-note">Clue {room.speakerPosition + 1} of {room.speakingOrder.length}</p>
      </section>
      <PlayerGrid room={room} />
    </Layout>
  );
}

function OnlineDiscussion({ room, isHost, busy, act }: RoomViewProps) {
  return (
    <Layout eyebrow={`Round ${room.round}`} title="Discuss and suspect" subtitle="Who knows a different word—and who knows nothing?" footer={isHost ? <button className="button primary" disabled={busy} onClick={() => void act('advance')}><Icon name="vote" size={18} />Start private vote</button> : <p className="meta center">The host will open voting.</p>}>
      <RoomHeader room={room} />
      <section className="panel online-stage"><Icon name="chat" size={38} /><h2 className="panel-title large">Make your case</h2><p className="panel-note">Talk freely, but never say your secret word.</p></section>
      <PlayerGrid room={room} />
    </Layout>
  );
}

function OnlineVote({ room, uid, isHost, busy, act }: RoomViewProps) {
  const voted = (room.votedUids ?? []).includes(uid);
  const me = room.players.find((player) => player.uid === uid);
  const choices = room.players.filter((player) => player.alive && player.uid !== uid && (!room.runoff || room.runoff.includes(player.uid)));
  return (
    <Layout eyebrow={room.runoff ? 'Revote' : `Round ${room.round}`} title="Cast your vote" subtitle="Your choice stays private." footer={<><p className="meta center">{room.votesCast} of {room.eligibleVoters} votes cast</p>{isHost && room.votesCast > 0 && room.votesCast < room.eligibleVoters && <button className="button ghost" disabled={busy} onClick={() => void act('closeVote')}>Close vote early</button>}</>}>
      <RoomHeader room={room} />
      {!me?.alive ? <section className="panel online-stage"><Icon name="eye" size={34} /><h2 className="panel-title">You are observing</h2><p className="panel-note">Only players still in the game can vote.</p></section> : voted ? <section className="panel online-stage"><Icon name="check" size={40} /><h2 className="panel-title large">Vote received</h2><p className="panel-note">Waiting for the rest of the table.</p></section> : <div className="online-ballot">{choices.map((player) => { const index = room.players.findIndex((candidate) => candidate.uid === player.uid); return <button className="vote-card" disabled={busy} key={player.uid} onClick={() => void act('vote', { targetUid: player.uid })}><Avatar name={player.name} index={index} size="lg" /><span className="vote-name">{player.name}</span></button>; })}</div>}
    </Layout>
  );
}

function OnlineStalemate({ room, isHost, busy, act }: RoomViewProps) {
  const names = room.players.filter((player) => room.spared?.includes(player.uid)).map((player) => player.name).join(' and ');
  return <Layout eyebrow="Still tied" title="Nobody leaves" subtitle={`${names} remain in the game.`} footer={isHost ? <button className="button primary" disabled={busy} onClick={() => void act('nextRound')}>Next round<Icon name="arrow" size={16} /></button> : <p className="meta center">Waiting for the host.</p>}><RoomHeader room={room} /><section className="panel online-stage"><Icon name="users" size={40} /><p className="panel-note">The revote was level again, so the table moves on.</p></section></Layout>;
}

function OnlineEliminated({ room, isHost, busy, act }: RoomViewProps) {
  const eliminated = room.lastEliminated;
  return <Layout eyebrow="The verdict" title={`${eliminated?.name} was ${eliminated ? ROLE_LABELS[eliminated.role] : 'eliminated'}`} footer={isHost ? <button className="button primary" disabled={busy} onClick={() => void act('nextRound')}>Next round<Icon name="arrow" size={16} /></button> : <p className="meta center">Waiting for the host.</p>}><RoomHeader room={room} /><section className={`panel online-stage ${eliminated?.role ?? ''}`}>{eliminated && <Icon name={ROLE_ICONS[eliminated.role]} size={54} />}<p className="panel-note">The game continues.</p></section></Layout>;
}

function OnlineGuess({ room, uid, busy, act }: RoomViewProps) {
  const [guess, setGuess] = useState('');
  const isMrWhite = room.lastEliminated?.uid === uid;
  return <Layout eyebrow="A final chance" title="Mr. White may steal the win" subtitle={isMrWhite ? 'Name the Civilians’ secret word.' : `Waiting for ${room.lastEliminated?.name} to guess.`}><RoomHeader room={room} />{isMrWhite && <form className="panel guess-panel" onSubmit={(event) => { event.preventDefault(); if (guess.trim()) void act('guess', { guess }); }}><input className="text-input" value={guess} autoFocus autoComplete="off" placeholder="Secret word" onChange={(event) => setGuess(event.target.value)} /><button className="button primary" disabled={!guess.trim() || busy}>Submit guess</button></form>}</Layout>;
}

function OnlineResults({ room, isHost, busy, act }: RoomViewProps) {
  const result = room.result!;
  return (
    <Layout
      eyebrow="Game over"
      title={result.winner === 'civilians' ? 'The Civilians prevail' : result.winner === 'mrwhite' ? 'Mr. White takes the game' : 'The impostors triumph'}
      footer={isHost ? <button className="button primary" disabled={busy || !!validateRoles(room.players.length, room.roleCounts)} onClick={() => void act('start')}><Icon name="replay" size={18} />Start a new game</button> : <p className="meta center">The host can deal another game.</p>}
    >
      <RoomHeader room={room} />
      <section className="words-duo"><div className="word-tile civilian"><span className="eyebrow">Civilians</span><span className="word-tile-word">{result.civilianWord}</span></div><span className="vs">vs</span><div className="word-tile undercover"><span className="eyebrow">Undercover</span><span className="word-tile-word">{result.undercoverWord}</span></div></section>
      <p className="category-line">{result.categoryName}</p>
      <OnlineRoles room={room} isHost={isHost} busy={busy} act={act} />
      <section className="panel ledger"><div className="panel-head"><h2 className="panel-title">The table</h2></div><ul className="ledger-list">{result.roles.map((player) => <li className="ledger-row" key={player.uid}><span className="ledger-name"><span className="ledger-player">{player.name}</span></span><span className={`role-tag ${player.role}`}><Icon name={ROLE_ICONS[player.role]} size={13} />{ROLE_LABELS[player.role]}</span></li>)}</ul></section>
    </Layout>
  );
}
