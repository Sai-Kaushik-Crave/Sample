import { useState, type KeyboardEvent } from 'react';
import type { Game } from '../game/types';
import { haptics } from '../haptics';
import { sfx } from '../sound';
import { useTheme } from '../theme';
import { withTransition } from '../transitions';
import { Avatar } from './Avatar';
import { Emblem } from './Emblem';
import { Icon } from './Icon';
import { Layout } from './Layout';
import { LETTERED, Letters } from './Letters';
import { wordSizeClass } from './wordSize';

interface RevealProps {
  game: Game;
  onDone: () => void;
  onHome: () => void;
}

/** One player's private look at their word. Rendered with a fresh key for each player. */
export function Reveal({ game, onDone, onHome }: RevealProps) {
  const index = game.revealIndex;
  const player = game.players[index];
  const [ready, setReady] = useState(false);
  const [holding, setHolding] = useState(false);
  const [seen, setSeen] = useState(false);
  const isLast = index === game.players.length - 1;
  // Some themes bring the word in letter by letter each time the card is held.
  const lettered = LETTERED.has(useTheme());

  const show = () => {
    if (!holding) {
      haptics.reveal();
      sfx.flip();
    }
    setHolding(true);
    setSeen(true);
  };
  const hide = () => setHolding(false);
  const onKey = (down: boolean) => (e: KeyboardEvent) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (down) show();
    else hide();
  };

  const progress = (
    <div className="progress-line" aria-label={`Player ${index + 1} of ${game.players.length}`}>
      {game.players.map((_, i) => (
        <span key={i} className={i < index ? 'done' : i === index ? 'current' : ''} />
      ))}
    </div>
  );

  if (!ready) {
    return (
      <Layout
        onBack={onHome}
        backLabel="Home"
        backIcon="home"
        footer={
          <button className="button primary" onClick={() => withTransition('forward', () => setReady(true))}>
            <Icon name="eye" size={18} />I am {player.name}
          </button>
        }
      >
        <div className="pass">
          {progress}
          <p className="eyebrow">
            Player {index + 1} of {game.players.length}
          </p>
          <p className="pass-label">Pass the phone to</p>
          <div className="halo">
            <Avatar name={player.name} index={index} size="xl" />
          </div>
          <h1 className="pass-name">{player.name}</h1>
          <p className="muted">Everyone else, please look away.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      footer={
        <button className="button primary" disabled={!seen || holding} onClick={onDone}>
          {isLast ? 'Begin the round' : 'Done · Pass the phone'}
          <Icon name="arrow" size={16} />
        </button>
      }
    >
      {progress}
      <button
        className={holding ? 'flip-card flipped' : 'flip-card'}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          show();
        }}
        onPointerUp={hide}
        onPointerCancel={hide}
        onLostPointerCapture={hide}
        onKeyDown={onKey(true)}
        onKeyUp={onKey(false)}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="Press and hold to see your word"
      >
        <span className="flip-inner">
          <span className="flip-face flip-front">
            <span className="card-corner top">MW</span>
            <span className="card-corner bottom">MW</span>
            <Emblem className="card-emblem" />
            <span className="card-prompt">
              <span className="eyebrow">Press &amp; hold</span>
              <span className="card-prompt-text">to reveal your word</span>
            </span>
          </span>
          {player.word !== null ? (
            <span className="flip-face flip-back">
              <span className="eyebrow dark">Your secret word</span>
              <span className={`secret-word${wordSizeClass(player.word)}`}>
                {lettered ? <Letters text={player.word} active={holding} /> : player.word}
              </span>
              <span className="card-rule" />
              <span className="card-note">Keep it to yourself, {player.name}.</span>
            </span>
          ) : (
            <span className="flip-face flip-back mrwhite">
              <Icon name="hat" size={56} className="mrwhite-icon" />
              <span className="eyebrow">Your role</span>
              <span className="secret-word">
                {lettered ? <Letters text={'You are Mr.\u00a0White'} active={holding} /> : <>You are Mr.&nbsp;White</>}
              </span>
              <span className="card-rule" />
              <span className="card-note">You have no word. Listen closely, blend in, and deduce it.</span>
            </span>
          )}
        </span>
      </button>
      <p className="hint-line">
        <Icon name="lock" size={14} />
        {seen ? 'Release to hide it again.' : 'Make sure nobody else can see the screen.'}
      </p>
    </Layout>
  );
}
