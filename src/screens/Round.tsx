import { useEffect, useState } from 'react';
import type { Game } from '../game/types';
import { haptics } from '../haptics';
import { sfx } from '../sound';
import { withTransition } from '../transitions';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { Layout } from './Layout';
import { listNames } from './names';

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const toRoman = (n: number) => NUMERALS[n - 1] ?? String(n);

interface RoundProps {
  game: Game;
  /** Seconds each player gets for their clue; 0 turns the timer off. */
  clueSeconds: number;
  /** Seconds for the discussion before the vote; 0 turns the timer off. */
  discussionSeconds: number;
  /** Place in the speaking order; kept by the app so coming back from the vote lands on Discuss. */
  position: number;
  onPosition: (position: number) => void;
  onVote: () => void;
  onHome: () => void;
}

/** Walks the group through the clues one speaker at a time, then into discussion. */
export function Round({ game, clueSeconds, discussionSeconds, position, onPosition, onVote, onHome }: RoundProps) {
  const order = game.speakingOrder;
  const discussing = position >= order.length;
  const alive = game.players.filter((p) => p.alive).length;
  const speaker = discussing ? null : order[position];
  const tied = game.runoff?.map((i) => game.players[i].name);

  const moveTo = (next: number) => {
    if (next === position) return;
    haptics.tap();
    withTransition(next > position ? 'next' : 'prev', () => onPosition(next));
  };

  return (
    <Layout
      onBack={onHome}
      backLabel="Home"
      backIcon="home"
      footer={
        discussing ? (
          <button className="button primary" onClick={onVote}>
            <Icon name={tied ? 'scales' : 'vote'} size={18} />
            {tied ? 'Back to the revote' : 'Cast the vote'}
          </button>
        ) : (
          <>
            <button className="button primary" onClick={() => moveTo(position + 1)}>
              {position === order.length - 1 ? 'Open the discussion' : `Next · ${game.players[order[position + 1]].name}`}
              <Icon name="arrow" size={16} />
            </button>
            <button className="button ghost slim" onClick={onVote}>
              {tied ? 'Back to the revote' : 'Skip to the vote'}
            </button>
          </>
        )
      }
    >
      <div className="round-header">
        <span className="round-title">Round {toRoman(game.round)}</span>
        <span className="round-meta">{alive} players remain</span>
      </div>

      {speaker !== null ? (
        <Spotlight
          key={position}
          name={game.players[speaker].name}
          index={speaker}
          position={position}
          total={order.length}
          seconds={clueSeconds}
        />
      ) : (
        <Discussion
          seconds={discussionSeconds}
          text={
            tied
              ? `${listNames(tied)} are tied. Hear them out, then vote again between them.`
              : 'Whose clue rang false? Who is bluffing? Debate it, then cast your vote.'
          }
        />
      )}

      <div className="speaker-strip" aria-label="Speaking order">
        {order.map((index, i) => (
          <button
            key={index}
            className={['strip-item', i < position ? 'done' : '', i === position ? 'current' : ''].join(' ')}
            onClick={() => moveTo(i)}
            aria-label={`${game.players[index].name}${i < position ? ', done' : ''}`}
          >
            <Avatar name={game.players[index].name} index={index} size="sm" faded={i < position} />
            <span className="strip-name">{game.players[index].name}</span>
          </button>
        ))}
      </div>
    </Layout>
  );
}

const RING_RADIUS = 80;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/** 125 → "2:05". */
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/**
 * A countdown that starts at once, ticks softly for its last seconds and sounds an
 * alert at zero. `seconds` of 0 means no timer.
 */
function useCountdown(seconds: number, urgentAt: number) {
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(seconds > 0);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setLeft((l) => Math.max(l - 1, 0)), 1000);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (!seconds || !running) return;
    if (left === 0) {
      setRunning(false);
      sfx.timeUp();
      haptics.eliminate();
    } else if (left <= Math.min(urgentAt, 5)) {
      sfx.tick();
    }
  }, [left, seconds, running, urgentAt]);

  const timeUp = seconds > 0 && left === 0;
  return {
    seconds,
    left,
    running,
    timeUp,
    urgent: seconds > 0 && left <= urgentAt,
    /** Pauses or resumes, or starts again once time is up. */
    toggle: () => {
      if (timeUp) {
        setLeft(seconds);
        setRunning(true);
      } else {
        setRunning((r) => !r);
      }
    },
  };
}

type Countdown = ReturnType<typeof useCountdown>;

/** A gold ring around the stage's centrepiece that empties as time runs out. */
function TimerRing({ countdown: { seconds, left, urgent } }: { countdown: Countdown }) {
  return (
    <svg className="timer-ring" viewBox="0 0 180 180" aria-hidden="true">
      <defs>
        <linearGradient id="timer-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--accent-1)' }} />
          <stop offset="1" style={{ stopColor: 'var(--accent-3)' }} />
        </linearGradient>
      </defs>
      <circle className="timer-track" cx="90" cy="90" r={RING_RADIUS} />
      <circle
        className={urgent ? 'timer-progress urgent' : 'timer-progress'}
        cx="90"
        cy="90"
        r={RING_RADIUS}
        strokeDasharray={RING_LENGTH}
        strokeDashoffset={RING_LENGTH * (1 - left / seconds)}
      />
    </svg>
  );
}

function TimerControls({ countdown: { left, running, timeUp, urgent, toggle } }: { countdown: Countdown }) {
  return (
    <div className="timer-row">
      <span className={urgent ? 'timer-text urgent' : 'timer-text'} aria-live="polite">
        {timeUp ? "Time's up" : clock(left)}
      </span>
      <button
        className="round-icon-button"
        aria-label={timeUp ? 'Restart timer' : running ? 'Pause timer' : 'Resume timer'}
        onClick={toggle}
      >
        <Icon name={timeUp ? 'replay' : running ? 'pause' : 'play'} size={16} />
      </button>
    </div>
  );
}

interface SpotlightProps {
  name: string;
  index: number;
  position: number;
  total: number;
  seconds: number;
}

function Spotlight({ name, index, position, total, seconds }: SpotlightProps) {
  const countdown = useCountdown(seconds, 5);

  return (
    <div className={countdown.timeUp ? 'stage time-up' : 'stage'}>
      <p className="eyebrow">
        Speaker {position + 1} of {total}
      </p>
      <div className="stage-avatar">
        {seconds > 0 && <TimerRing countdown={countdown} />}
        <Avatar name={name} index={index} size="xl" />
      </div>
      <h1 className="stage-name">{name}</h1>
      <p className="stage-text">Offer one word that hints at your secret.</p>
      {seconds > 0 && <TimerControls countdown={countdown} />}
    </div>
  );
}

/** The debate before the vote, with an optional timer around its icon. */
function Discussion({ seconds, text }: { seconds: number; text: string }) {
  const countdown = useCountdown(seconds, 10);
  const icon = (
    <div className="stage-icon">
      <Icon name="chat" size={38} />
    </div>
  );

  return (
    <div className={countdown.timeUp ? 'stage discussion time-up' : 'stage discussion'}>
      {seconds > 0 ? (
        <div className="stage-avatar">
          <TimerRing countdown={countdown} />
          {icon}
        </div>
      ) : (
        icon
      )}
      <p className="eyebrow">Deliberation</p>
      <h1 className="stage-name">{countdown.timeUp ? 'Time to vote' : 'Discuss'}</h1>
      <p className="stage-text">{text}</p>
      {seconds > 0 && <TimerControls countdown={countdown} />}
    </div>
  );
}
