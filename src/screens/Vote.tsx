import { useState } from 'react';
import { ballot } from '../game/rules';
import type { Game } from '../game/types';
import { haptics } from '../haptics';
import { useTheme } from '../theme';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { Layout } from './Layout';
import { listNames } from './names';
import { LINKS, PlayerLinks } from './PlayerLinks';

interface VoteProps {
  game: Game;
  onEliminate: (index: number) => void;
  /** Several players are level on votes. */
  onTie: (indexes: number[]) => void;
  onBack: () => void;
}

/** The group votes out loud; one player is tapped, or everyone tied for the most votes. */
export function Vote({ game, onEliminate, onTie, onBack }: VoteProps) {
  const [selected, setSelected] = useState<number[]>([]);
  const runoff = game.runoff;
  const tied = selected.length > 1;
  const order = ballot(game);
  const links = LINKS[useTheme()];

  function toggle(index: number) {
    haptics.tap();
    setSelected((s) => (s.includes(index) ? s.filter((i) => i !== index) : [...s, index]));
  }

  let action;
  if (tied) {
    action = (
      <button className="button primary" onClick={() => onTie(selected)}>
        <Icon name="scales" size={18} />
        {runoff ? 'Still tied · Nobody leaves' : `Tied · Revote between ${selected.length}`}
      </button>
    );
  } else {
    action = (
      <button
        className="button danger"
        disabled={selected.length === 0}
        onClick={() => selected.length === 1 && onEliminate(selected[0])}
      >
        {selected.length === 0 ? 'Select a player' : `Eliminate ${game.players[selected[0]].name}`}
      </button>
    );
  }

  return (
    <Layout
      eyebrow={runoff ? 'The revote' : 'The vote'}
      title={runoff ? 'Break the tie' : 'Who will be eliminated?'}
      subtitle={
        runoff
          ? `${listNames(runoff.map((i) => game.players[i].name))} are level. Let them plead their case, then vote again.`
          : 'Decide together, then select the player with the most votes.'
      }
      onBack={onBack}
      footer={action}
    >
      <div className="vote-grid">
        {links && <PlayerLinks kind={links} lit={order.map((i) => selected.includes(i))} />}
        {order.map((i, n) => {
          const isSelected = selected.includes(i);
          return (
            <button
              key={i}
              className={isSelected ? (tied ? 'vote-card tied' : 'vote-card selected') : 'vote-card'}
              style={{ animationDelay: `${120 + n * 50}ms` }}
              aria-pressed={isSelected}
              onClick={() => toggle(i)}
            >
              <Avatar name={game.players[i].name} index={i} size="lg" />
              <span className="vote-name">{game.players[i].name}</span>
              <span className="vote-mark">{isSelected ? (tied ? 'Tied' : 'Selected') : ' '}</span>
            </button>
          );
        })}
      </div>
      <p className="hint-line">
        <Icon name="scales" size={14} />
        {runoff
          ? 'Still level? Select them all to spare them.'
          : 'Votes level? Select everyone tied.'}
      </p>
    </Layout>
  );
}
