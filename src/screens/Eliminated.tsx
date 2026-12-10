import { useEffect, useState, type FormEvent } from 'react';
import { isCorrectGuess } from '../game/guess';
import { awaitingMrWhiteGuess } from '../game/rules';
import { ROLE_LABELS, type Game } from '../game/types';
import { haptics } from '../haptics';
import { sfx } from '../sound';
import { Avatar } from './Avatar';
import { Icon, ROLE_ICONS } from './Icon';
import { Layout } from './Layout';

const SUSPENSE_MS = 1600;

interface EliminatedProps {
  game: Game;
  onGuess: (guess: string) => void;
  onNextRound: () => void;
  onResults: () => void;
}

export function Eliminated({ game, onGuess, onNextRound, onResults }: EliminatedProps) {
  const [guess, setGuess] = useState('');
  const [revealed, setRevealed] = useState(false);
  const index = game.lastEliminated!;
  const player = game.players[index];
  const guessing = awaitingMrWhiteGuess(game);

  useEffect(() => {
    sfx.drumroll(SUSPENSE_MS / 1000 - 0.1);
    const timer = setTimeout(() => {
      setRevealed(true);
      sfx.reveal();
      haptics.eliminate();
    }, SUSPENSE_MS);
    return () => clearTimeout(timer);
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!guess.trim()) return;
    if (isCorrectGuess(guess, game.civilianWord, game.undercoverWord)) sfx.win();
    else sfx.lose();
    onGuess(guess);
  }

  let footer = null;
  if (revealed && game.winner) {
    footer = (
      <button className="button primary" onClick={onResults}>
        <Icon name="crown" size={18} />
        Reveal the verdict
      </button>
    );
  } else if (revealed && !guessing) {
    footer = (
      <button className="button primary" onClick={onNextRound}>
        Next round
        <Icon name="arrow" size={16} />
      </button>
    );
  }

  return (
    <Layout footer={footer}>
      <div className={revealed ? `verdict-card flipped ${player.role}` : 'verdict-card'}>
        <div className="verdict-inner">
          <div className="verdict-face verdict-front">
            <span className="card-corner top">?</span>
            <span className="card-corner bottom">?</span>
            <Avatar name={player.name} index={index} size="lg" />
            <p className="eyebrow">The verdict</p>
            <p className="verdict-lead">{player.name} was…</p>
            <span className="question-mark" aria-hidden="true">
              ?
            </span>
          </div>
          <div className="verdict-face verdict-back">
            <span className="card-corner top">
              <Icon name={ROLE_ICONS[player.role]} size={14} />
            </span>
            <span className="card-corner bottom">
              <Icon name={ROLE_ICONS[player.role]} size={14} />
            </span>
            <Avatar name={player.name} index={index} size="md" />
            <p className="verdict-lead">{player.name} was</p>
            <Icon name={ROLE_ICONS[player.role]} size={54} className="verdict-icon" />
            <h1 className="verdict-role">{ROLE_LABELS[player.role]}</h1>
          </div>
        </div>
      </div>

      {revealed && guessing && (
        <form className="panel guess-panel" onSubmit={submit}>
          <p className="eyebrow">A final chance</p>
          <h2 className="panel-title large">Name the secret word</h2>
          <p className="panel-note">Guess the Civilians' word, {player.name}. Get it right and the victory is yours.</p>
          <input
            className="text-input"
            value={guess}
            placeholder="Your guess"
            autoFocus
            autoComplete="off"
            enterKeyHint="done"
            aria-label="Mr. White's guess"
            onChange={(e) => setGuess(e.target.value)}
          />
          <button className="button primary" type="submit" disabled={!guess.trim()}>
            Submit guess
          </button>
        </form>
      )}

      {game.mrWhiteGuess !== null && (
        <div className={game.winner === 'mrwhite' ? 'notice success' : 'notice fail'}>
          <Icon name={game.winner === 'mrwhite' ? 'check' : 'close'} size={18} />
          {game.winner === 'mrwhite'
            ? `“${game.mrWhiteGuess}” is correct. Mr. White takes the game.`
            : `“${game.mrWhiteGuess}” is incorrect.`}
        </div>
      )}

      {revealed && !guessing && !game.winner && (
        <p className="verdict-note">
          {player.role === 'civilian'
            ? 'An innocent Civilian. The impostors remain among you.'
            : 'Well spotted. But the game is not over yet.'}
        </p>
      )}
      {revealed && game.winner && game.winner !== 'mrwhite' && (
        <p className="verdict-note">And with that, the game is decided.</p>
      )}
    </Layout>
  );
}
