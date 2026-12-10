import { useEffect } from 'react';
import type { Game } from '../game/types';
import { haptics } from '../haptics';
import { sfx } from '../sound';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { Layout } from './Layout';
import { listNames } from './names';

interface StalemateProps {
  game: Game;
  onNextRound: () => void;
}

/** The revote was level again, so nobody is eliminated this round. */
export function Stalemate({ game, onNextRound }: StalemateProps) {
  const spared = game.spared ?? [];

  useEffect(() => {
    sfx.deadlock();
    haptics.reveal();
  }, []);

  return (
    <Layout
      footer={
        <button className="button primary" onClick={onNextRound}>
          Next round
          <Icon name="arrow" size={16} />
        </button>
      }
    >
      <div className="stage deadlock">
        <div className="stage-icon">
          <Icon name="scales" size={40} />
        </div>
        <p className="eyebrow">Deadlock</p>
        <h1 className="stage-name">Nobody leaves</h1>
        <p className="stage-text">
          {listNames(spared.map((i) => game.players[i].name))} are level again, so nobody is eliminated this round.
        </p>
        <div className="spared-row">
          {spared.map((i) => (
            <Avatar key={i} name={game.players[i].name} index={i} />
          ))}
        </div>
      </div>
    </Layout>
  );
}
