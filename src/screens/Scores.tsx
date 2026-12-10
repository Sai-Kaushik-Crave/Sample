import { useState } from 'react';
import { mvp, POINTS, ranked, type Session } from '../game/scores';
import { ROLE_LABELS, type Role } from '../game/types';
import { Avatar } from './Avatar';
import { ConfirmDialog } from './ConfirmDialog';
import { Icon } from './Icon';
import { Layout } from './Layout';

/** "Civilian +2 · Undercover +10 · Mr. White +6", wrapping only between roles. */
export const POINTS_RULE = (Object.keys(POINTS) as Role[])
  .map((role) => `${ROLE_LABELS[role]} +${POINTS[role]}`.replace(/ /g, '\u00a0'))
  .join(' · ');

interface StandingsListProps {
  session: Session;
  /** Names in seating order, so players keep their seat colour. */
  seats: readonly string[];
  /** Points from the game just played, by name, shown beside each total. */
  gained?: ReadonlyMap<string, number>;
}

/** The night's leaderboard: rank, player, points. */
export function StandingsList({ session, seats, gained }: StandingsListProps) {
  const best = mvp(session);
  const seat = (name: string) => seats.findIndex((s) => s.toLowerCase() === name.toLowerCase());

  return (
    <ol className="standings-list">
      {ranked(session).map((standing, i) => {
        const index = seat(standing.name);
        const plus = gained?.get(standing.name.toLowerCase()) ?? 0;
        return (
          <li
            key={standing.name}
            className={standing.rank === 1 && standing.points > 0 ? 'standing-row top' : 'standing-row'}
            style={{ animationDelay: `${200 + i * 60}ms` }}
          >
            <span className="standing-rank">{standing.rank}</span>
            <Avatar name={standing.name} index={index >= 0 ? index : seats.length + i} size="sm" />
            <span className="standing-name">
              <span className="standing-player">{standing.name}</span>
              {standing.name === best?.name && <span className="mvp-tag">MVP</span>}
            </span>
            {plus > 0 && <span className="standing-gain">+{plus}</span>}
            <span className="standing-points" aria-label={`${standing.points} points`}>
              {standing.points}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

interface ScoresProps {
  session: Session;
  seats: readonly string[];
  onBack: () => void;
  onReset: () => void;
}

/** The standings between games, with the MVP up top and a way to start a fresh night. */
export function Scores({ session, seats, onBack, onReset }: ScoresProps) {
  const [confirming, setConfirming] = useState(false);
  const best = mvp(session);

  return (
    <Layout
      eyebrow="Tonight"
      title="The standings"
      subtitle={`${session.games} ${session.games === 1 ? 'game' : 'games'} played. Winners score ${POINTS_RULE}.`}
      onBack={onBack}
      footer={
        <button className="button" onClick={() => setConfirming(true)}>
          <Icon name="replay" size={18} />
          New session
        </button>
      }
    >
      {best && (
        <div className="mvp-card">
          <div className="stage-icon">
            <Icon name="crown" size={34} />
          </div>
          <p className="eyebrow">MVP of the night</p>
          <h2 className="mvp-name">{best.name}</h2>
          <p className="muted small">
            {best.points} points · {best.wins} {best.wins === 1 ? 'win' : 'wins'} in {best.games}{' '}
            {best.games === 1 ? 'game' : 'games'}
          </p>
        </div>
      )}
      <section className="panel standings">
        <StandingsList session={session} seats={seats} />
      </section>

      {confirming && (
        <ConfirmDialog
          icon="replay"
          title="Start a new session?"
          text="Everyone's points go back to zero. This can't be undone."
          confirmLabel="Reset the scores"
          cancelLabel="Keep them"
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            onReset();
          }}
        />
      )}
    </Layout>
  );
}
