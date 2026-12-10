import { useEffect, useState, type CSSProperties } from 'react';
import { candidates, countVotes, voters } from '../game/rules';
import type { Game } from '../game/types';
import { haptics } from '../haptics';
import { sfx } from '../sound';
import { useTheme } from '../theme';
import { withTransition } from '../transitions';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { Layout } from './Layout';
import { listNames } from './names';
import { LINKS, PlayerLinks } from './PlayerLinks';

const COUNT_MS = 1500;

interface SecretVoteProps {
  game: Game;
  /** Votes cast so far: the chosen player, in voter order. */
  votes: number[];
  onVote: (player: number) => void;
  onEliminate: (index: number) => void;
  /** Several players are level on the most votes. */
  onTie: (indexes: number[]) => void;
  onBack: () => void;
}

/** The phone goes round and each player votes in private; then the app counts. */
export function SecretVote({ game, votes, onVote, onEliminate, onTie, onBack }: SecretVoteProps) {
  const order = voters(game);
  if (votes.length < order.length) {
    return (
      <Ballot
        // Fresh for each voter, so nobody sees the last voter's choice.
        key={votes.length}
        game={game}
        voter={order[votes.length]}
        position={votes.length}
        total={order.length}
        onVote={onVote}
        onBack={onBack}
      />
    );
  }
  return <Count game={game} votes={votes} onEliminate={onEliminate} onTie={onTie} />;
}

interface BallotProps {
  game: Game;
  voter: number;
  position: number;
  total: number;
  onVote: (player: number) => void;
  onBack: () => void;
}

function Ballot({ game, voter, position, total, onVote, onBack }: BallotProps) {
  const [ready, setReady] = useState(false);
  const [choice, setChoice] = useState<number | null>(null);
  const links = LINKS[useTheme()];
  const player = game.players[voter];
  const tied = game.runoff?.map((i) => game.players[i].name);
  const choices = candidates(game, voter);

  const progress = (
    <div className="progress-line" aria-label={`Voter ${position + 1} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < position ? 'done' : i === position ? 'current' : ''} />
      ))}
    </div>
  );

  if (!ready) {
    return (
      <Layout
        onBack={onBack}
        footer={
          <button className="button primary" onClick={() => withTransition('forward', () => setReady(true))}>
            <Icon name="lock" size={18} />I am {player.name}
          </button>
        }
      >
        <div className="pass">
          {progress}
          <p className="eyebrow">
            {tied ? 'Secret revote' : 'Secret ballot'} · Voter {position + 1} of {total}
          </p>
          <p className="pass-label">Pass the phone to</p>
          <div className="halo">
            <Avatar name={player.name} index={voter} size="xl" />
          </div>
          <h1 className="pass-name">{player.name}</h1>
          <p className="muted">Everyone else, please look away.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      eyebrow={`Voter ${position + 1} of ${total}`}
      title={`Your vote, ${player.name}`}
      subtitle={tied ? `Break the tie between ${listNames(tied)}.` : 'Choose the player you trust least.'}
      footer={
        <button className="button danger" disabled={choice === null} onClick={() => choice !== null && onVote(choice)}>
          {choice === null ? 'Select a player' : 'Cast my vote'}
        </button>
      }
    >
      <div className="vote-grid">
        {links && <PlayerLinks kind={links} lit={choices.map((i) => choice === i)} />}
        {choices.map((i, n) => (
          <button
            key={i}
            className={choice === i ? 'vote-card selected' : 'vote-card'}
            style={{ animationDelay: `${120 + n * 50}ms` }}
            aria-pressed={choice === i}
            onClick={() => {
              haptics.tap();
              setChoice(i);
            }}
          >
            <Avatar name={game.players[i].name} index={i} size="lg" />
            <span className="vote-name">{game.players[i].name}</span>
            <span className="vote-mark">{choice === i ? 'Your vote' : ' '}</span>
          </button>
        ))}
      </div>
      <p className="hint-line">
        <Icon name="lock" size={14} />
        Nobody sees your vote, only the final count.
      </p>
    </Layout>
  );
}

interface CountProps {
  game: Game;
  votes: number[];
  onEliminate: (index: number) => void;
  onTie: (indexes: number[]) => void;
}

/** A moment of suspense, then the votes per player, most first. */
function Count({ game, votes, onEliminate, onTie }: CountProps) {
  const [revealed, setRevealed] = useState(false);
  const { counts, leaders } = countVotes(votes);
  const tied = leaders.length > 1;
  const top = counts[0]?.votes ?? 0;
  const leaderNames = listNames(leaders.map((i) => game.players[i].name));

  useEffect(() => {
    sfx.drumroll(COUNT_MS / 1000 - 0.1);
    const timer = setTimeout(() => {
      setRevealed(true);
      sfx.reveal();
      haptics.reveal();
    }, COUNT_MS);
    return () => clearTimeout(timer);
  }, []);

  let footer = null;
  if (revealed && tied) {
    footer = (
      <button className="button primary" onClick={() => onTie(leaders)}>
        <Icon name="scales" size={18} />
        {game.runoff ? 'Still tied · Nobody leaves' : `Tied · Revote between ${leaders.length}`}
      </button>
    );
  } else if (revealed) {
    footer = (
      <button className="button danger" onClick={() => onEliminate(leaders[0])}>
        Eliminate {game.players[leaders[0]].name}
      </button>
    );
  }

  return (
    <Layout
      eyebrow="The count"
      title="The votes are in"
      subtitle={`${votes.length} votes, cast in secret.`}
      footer={footer}
    >
      {!revealed ? (
        <div className="counting">
          <div className="stage-icon">
            <Icon name="vote" size={38} />
          </div>
          <p className="stage-text">Counting the votes…</p>
        </div>
      ) : (
        <>
          <ol className="tally">
            {counts.map(({ player, votes: n }, row) => {
              const leading = leaders.includes(player);
              return (
                <li
                  key={player}
                  className={leading ? (tied ? 'tally-row tied' : 'tally-row leader') : 'tally-row'}
                  style={{ animationDelay: `${row * 90}ms` }}
                >
                  <Avatar name={game.players[player].name} index={player} size="sm" />
                  <span className="tally-main">
                    <span className="tally-name">{game.players[player].name}</span>
                    <span className="tally-bar">
                      <span
                        style={{ '--share': `${(n / top) * 100}%`, animationDelay: `${200 + row * 90}ms` } as CSSProperties}
                      />
                    </span>
                  </span>
                  <span className="tally-count" aria-label={`${n} vote${n === 1 ? '' : 's'}`}>
                    {n}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="verdict-note">
            {tied
              ? `${leaderNames} are level on ${top} vote${top === 1 ? '' : 's'} each.`
              : `${leaderNames} has the most votes.`}
          </p>
        </>
      )}
    </Layout>
  );
}
