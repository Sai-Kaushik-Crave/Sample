import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { winningPlayers } from '../game/rules';
import { gamePoints, type Session } from '../game/scores';
import { ROLE_LABELS, type Game, type Winner } from '../game/types';
import { haptics } from '../haptics';
import { sfx } from '../sound';
import { Avatar } from './Avatar';
import { Emblem } from './Emblem';
import { Icon, ROLE_ICONS } from './Icon';
import { Layout } from './Layout';
import { POINTS_RULE, StandingsList } from './Scores';
import { wordSizeClass } from './wordSize';

const HEADLINES: Record<Winner, { title: string; text: string }> = {
  civilians: { title: 'The Civilians prevail', text: 'Every impostor has been unmasked.' },
  impostors: { title: 'The impostors triumph', text: 'They deceived the table to the very end.' },
  mrwhite: { title: 'Mr. White takes the night', text: 'With no word at all, they named it.' },
};

/** Gold bubbles rising like champagne, once. */
function Champagne() {
  const [bubbles] = useState(() =>
    Array.from({ length: 46 }, () => ({
      left: Math.random() * 100,
      size: 2 + Math.random() * 5,
      delay: Math.random() * 2.5,
      duration: 3.5 + Math.random() * 3,
      sway: (Math.random() - 0.5) * 40,
    })),
  );
  // Portal to <body> so the bubbles rise across the screen itself, not the page.
  return createPortal(
    <div className="champagne" aria-hidden="true">
      {bubbles.map((b, i) => (
        <span
          key={i}
          style={
            {
              left: `${b.left}%`,
              width: b.size,
              height: b.size,
              animationDelay: `${b.delay}s`,
              animationDuration: `${b.duration}s`,
              '--sway': `${b.sway}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>,
    document.body,
  );
}

interface ResultsProps {
  game: Game;
  /** The night's scores, this game included. */
  session: Session;
  onPlayAgain: () => void;
  onEditPlayers: () => void;
  onHome: () => void;
}

export function Results({ game, session, onPlayAgain, onEditPlayers, onHome }: ResultsProps) {
  const winner = game.winner ?? 'civilians';
  const headline = HEADLINES[winner];
  const winners = new Set(winningPlayers(game));
  const points = gamePoints(game);
  const gained = new Map(game.players.map((player, i) => [player.name.toLowerCase(), points[i]]));

  useEffect(() => {
    haptics.win();
    sfx.win();
  }, []);

  return (
    <Layout
      footer={
        <>
          <button className="button primary" onClick={onPlayAgain}>
            <Icon name="replay" size={18} />
            Play again
          </button>
          <div className="button-row">
            <button className="button" onClick={onEditPlayers}>
              <Icon name="users" size={18} />
              Players
            </button>
            <button className="button ghost" onClick={onHome}>
              <Icon name="home" size={18} />
              Home
            </button>
          </div>
        </>
      }
    >
      <Champagne />
      <div className={`verdict-hero ${winner}`}>
        <Emblem className="verdict-emblem" />
        <p className="eyebrow">The verdict</p>
        <h1 className="verdict-title">{headline.title}</h1>
        <p className="verdict-sub">{headline.text}</p>
      </div>

      <section className="words-duo">
        <div className="word-tile civilian">
          <span className="eyebrow">Civilians</span>
          <span className={`word-tile-word${wordSizeClass(game.civilianWord)}`}>{game.civilianWord}</span>
        </div>
        <span className="vs">vs</span>
        <div className="word-tile undercover">
          <span className="eyebrow">Undercover</span>
          <span className={`word-tile-word${wordSizeClass(game.undercoverWord)}`}>{game.undercoverWord}</span>
        </div>
      </section>
      <p className="category-line">{game.categoryName}</p>

      <section className="panel ledger">
        <div className="panel-head">
          <h2 className="panel-title">The table</h2>
          <span className="panel-note">
            {winners.size} {winners.size === 1 ? 'winner' : 'winners'}
          </span>
        </div>
        <ul className="ledger-list">
          {game.players.map((player, i) => (
            <li
              key={i}
              className={['ledger-row', player.alive ? '' : 'out', winners.has(i) ? 'winner' : ''].join(' ')}
              style={{ animationDelay: `${300 + i * 70}ms` }}
            >
              <Avatar name={player.name} index={i} size="sm" faded={!player.alive} />
              <span className="ledger-name">
                <span className="ledger-player">{player.name}</span>
                {!player.alive && <span className="ledger-out">Eliminated</span>}
              </span>
              <span className={`role-tag ${player.role}`}>
                <Icon name={ROLE_ICONS[player.role]} size={13} />
                {ROLE_LABELS[player.role]}
              </span>
              <span className="ledger-crown" aria-label={winners.has(i) ? 'Winner' : undefined}>
                {winners.has(i) && <Icon name="crown" size={16} />}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {session.games > 0 && (
        <section className="panel standings">
          <div className="panel-head">
            <h2 className="panel-title">Tonight's standings</h2>
            <span className="panel-note">
              {session.games} {session.games === 1 ? 'game' : 'games'}
            </span>
          </div>
          <StandingsList session={session} seats={game.players.map((p) => p.name)} gained={gained} />
          <p className="panel-note center">Winners score {POINTS_RULE}</p>
        </section>
      )}
    </Layout>
  );
}
