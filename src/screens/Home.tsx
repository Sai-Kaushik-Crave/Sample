import { mvp, type Session } from '../game/scores';
import { Emblem } from './Emblem';
import { Icon } from './Icon';
import { RolePortrait } from './RolePortrait';
import { Layout } from './Layout';

interface HomeProps {
  canContinue: boolean;
  session: Session;
  onScores: () => void;
  onContinue: () => void;
  onPassAndPlay: () => void;
  onOnline: () => void;
  onHowTo: () => void;
}

export function Home({ canContinue, session, onScores, onContinue, onPassAndPlay, onOnline, onHowTo }: HomeProps) {
  const leader = mvp(session);

  return (
    <Layout
      className="home-screen"
      footer={
        <>
          {canContinue && (
            <button className="button primary" onClick={onContinue}>
              <Icon name="play" size={16} />
              Continue game
            </button>
          )}
          <button className={canContinue ? 'button' : 'button primary'} onClick={onPassAndPlay}>
            <Icon name="cards" size={18} />
            Pass &amp; Play
          </button>
          <button className="button" onClick={onOnline}>
            <Icon name="users" size={18} />
            Play online
          </button>
          <button className="button ghost" onClick={onHowTo}>
            <Icon name="book" size={18} />
            How to play
          </button>
        </>
      }
    >
      <div className="hero">
        <div className="hero-heading">
        <Emblem className="hero-emblem" />
        <h1 className="hero-title">Mr. White</h1>
        <p className="hero-tagline">One word. Many secrets.</p>
        </div>
        <div className="card-fan" aria-hidden="true">
          <div className="fan-card civilian">
            <RolePortrait role="civilian" />
            <span>Civilian</span>
          </div>
          <div className="fan-card mrwhite">
            <RolePortrait role="mrwhite" />
            <span>Mr. White</span>
          </div>
          <div className="fan-card undercover">
            <RolePortrait role="undercover" />
            <span>Undercover</span>
          </div>
        </div>
        {session.games > 0 ? (
          // Mid-session, the line under the cards becomes the way into the standings.
          <button className="session-chip" onClick={onScores}>
            <Icon name="crown" size={14} />
            <span className="session-chip-text">
              {leader
                ? `${leader.name} leads · ${leader.points} pts`
                : `${session.games} ${session.games === 1 ? 'game' : 'games'} tonight`}
            </span>
            <Icon name="arrow" size={12} />
          </button>
        ) : (
          <p className="meta">3–20 players · 1,010 words</p>
        )}
      </div>
    </Layout>
  );
}
