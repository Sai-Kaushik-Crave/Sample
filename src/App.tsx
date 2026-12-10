import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { eliminate, nextRound, submitMrWhiteGuess, tieVote, voters } from './game/rules';
import { EMPTY_SESSION, recordGame, type Session } from './game/scores';
import { createGame, type RoleCounts } from './game/setup';
import type { Game } from './game/types';
import { categories, pickPair } from './game/words';
import { Backdrop } from './screens/Backdrop';
import { ConfirmDialog } from './screens/ConfirmDialog';
import { Eliminated } from './screens/Eliminated';
import { Home } from './screens/Home';
import { HowToPlay } from './screens/HowToPlay';
import { Icon, type IconName } from './screens/Icon';
import { closeTopModal } from './screens/Modal';
import { Players } from './screens/Players';
import { Results } from './screens/Results';
import { Reveal } from './screens/Reveal';
import { Round } from './screens/Round';
import { Scores } from './screens/Scores';
import { SecretVote } from './screens/SecretVote';
import { Setup, type VoteMode } from './screens/Setup';
import { Stalemate } from './screens/Stalemate';
import { Vote } from './screens/Vote';
import { setMuted, sfx } from './sound';
import { nextTheme, THEME_NAMES, ThemeContext, type Theme } from './theme';
import { load, save } from './storage';
import { revealFrom, withTransition, type TransitionKind } from './transitions';
import { useWakeLock } from './wakeLock';

const Online = lazy(() => import('./screens/Online').then((module) => ({ default: module.Online })));

type Screen =
  | 'home'
  | 'howto'
  | 'players'
  | 'setup'
  | 'reveal'
  | 'round'
  | 'vote'
  | 'eliminated'
  | 'stalemate'
  | 'results'
  | 'scores'
  | 'online';
/** The browser bar colour for each theme (index.html has Classic's). */
const THEME_COLOURS: Record<Theme, string> = { classic: '#09080b', sketch: '#f3efe4', casefile: '#1c1611', neon: '#0b0815' };
/** The theme button shows the theme it switches to. */
const THEME_ICONS: Record<Theme, IconName> = { classic: 'hat', sketch: 'pencil', casefile: 'magnifier', neon: 'fingerprint' };

const GAME_SCREENS: Screen[] = ['reveal', 'round', 'vote', 'eliminated', 'stalemate', 'results'];

interface AppState {
  screen: Screen;
  /** Where "Continue game" goes back to after visiting the home screen mid-game. */
  resumeScreen: Screen | null;
  names: string[];
  roleCounts: RoleCounts;
  categoryIds: string[];
  /** Seconds per clue; 0 turns the timer off. */
  clueSeconds: number;
  /** Seconds of discussion before each vote; 0 turns the timer off. */
  discussionSeconds: number;
  /** Place in this round's speaking order; past the end means discussion. */
  roundPosition: number;
  voteMode: VoteMode;
  /** Secret votes cast so far on the current ballot, in voter order. */
  votes: number[];
  /** Points across the night's games, until someone starts a new session. */
  session: Session;
  theme: Theme;
  muted: boolean;
  game: Game | null;
}

const STATE_KEY = 'mrwhite.state.v1';
const USED_PAIRS_KEY = 'mrwhite.usedPairs.v1';

const initialState: AppState = {
  screen: 'home',
  resumeScreen: null,
  names: [],
  roleCounts: { undercover: 0, mrWhite: 0 },
  categoryIds: categories.map((c) => c.id),
  clueSeconds: 30,
  discussionSeconds: 120,
  roundPosition: 0,
  voteMode: 'open',
  votes: [],
  session: EMPTY_SESSION,
  theme: 'classic',
  muted: false,
  game: null,
};

function loadState(): AppState {
  const state = { ...initialState, ...load<Partial<AppState>>(STATE_KEY, {}) };
  // Older saved games used null to request automatically suggested roles.
  if (!state.roleCounts) state.roleCounts = { undercover: 0, mrWhite: 0 };
  // Saved themes from older versions return to Classic.
  if (!THEME_NAMES[state.theme]) state.theme = 'classic';
  // A refresh mid-game resumes the game; if the saved game is missing, start from home.
  if (GAME_SCREENS.includes(state.screen) && !state.game) return { ...state, screen: 'home', resumeScreen: null };
  return state;
}

export default function App() {
  const [state, setState] = useState<AppState>(loadState);
  const [confirmingNewGame, setConfirmingNewGame] = useState(false);
  const [confirmingEnd, setConfirmingEnd] = useState(false);
  const update = (patch: Partial<AppState>) => setState((s) => ({ ...s, ...patch }));
  const { screen, game, names } = state;
  const theme = state.theme;
  const upcoming = nextTheme(theme);

  // Keep the phone awake from the deal until the verdict.
  useWakeLock(game !== null && GAME_SCREENS.includes(screen) && screen !== 'results');

  useEffect(() => {
    save(STATE_KEY, state);
  }, [state]);
  // Layout effect, so a view transition captures the new screen already scrolled to the top.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);
  useEffect(() => {
    setMuted(state.muted);
  }, [state.muted]);
  // Layout effect, so the theme is in place before the first paint and inside a theme transition.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOURS[theme]);
  }, [theme]);

  // A soft click on every button, except the hold-to-reveal card which has its own sound.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const button = (e.target as Element).closest?.('button');
      if (button && !button.disabled && !button.classList.contains('flip-card')) sfx.tap();
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  /** Changes screen with an animated transition. */
  const go = (kind: TransitionKind, patch: Partial<AppState>) => withTransition(kind, () => update(patch));
  const goHome = () => go('back', { screen: 'home', resumeScreen: screen });
  const startNewGame = () => go('forward', { game: null, resumeScreen: null, screen: 'players' });

  /** What the phone's back button (or a back swipe) does on the current screen. */
  function backAction(): (() => void) | null {
    switch (screen) {
      case 'howto':
      case 'players':
      case 'scores':
      case 'online':
        return () => go('back', { screen: 'home' });
      case 'setup':
        return () => go('back', { screen: 'players' });
      case 'reveal':
      case 'round':
        return goHome;
      case 'vote':
        return () => go('back', { screen: 'round' });
      case 'results':
        return () => go('back', { game: null, screen: 'home', resumeScreen: null });
      default:
        // Home leaves the app; an elimination can't be backed out of.
        return null;
    }
  }
  const back = useRef({ screen, action: backAction() });
  back.current = { screen, action: backAction() };

  // Without this, the phone's back button would close the game. Away from home (or with a
  // dialog open) we keep one extra history entry, and pressing back closes the dialog or
  // runs the screen's own back step instead.
  useEffect(() => {
    if ((screen !== 'home' || confirmingNewGame) && !history.state?.mrWhite) history.pushState({ mrWhite: true }, '');
  }, [screen, confirmingNewGame]);
  useEffect(() => {
    const onPopState = () => {
      const { screen, action } = back.current;
      if (closeTopModal()) {
        if (screen !== 'home') history.pushState({ mrWhite: true }, '');
      } else if (action) action();
      else if (screen !== 'home') history.pushState({ mrWhite: true }, '');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function startGame(counts: RoleCounts) {
    const pick = pickPair(state.categoryIds, load<string[]>(USED_PAIRS_KEY, []));
    save(USED_PAIRS_KEY, pick.used);
    go('forward', {
      game: createGame(names, counts, pick.pair),
      screen: 'reveal',
      resumeScreen: null,
      roundPosition: 0,
      votes: [],
    });
  }

  function renderScreen(): ReactNode {
    if (game) {
      switch (screen) {
        case 'reveal':
          return (
            <Reveal
              key={game.revealIndex}
              game={game}
              onHome={goHome}
              onDone={() => {
                const revealIndex = game.revealIndex + 1;
                go('forward', { game: { ...game, revealIndex }, screen: revealIndex < game.players.length ? 'reveal' : 'round' });
              }}
            />
          );
        case 'round':
          return (
            <Round
              key={game.round}
              game={game}
              clueSeconds={state.clueSeconds}
              discussionSeconds={state.discussionSeconds}
              position={state.roundPosition}
              onPosition={(roundPosition) => update({ roundPosition })}
              onHome={goHome}
              onVote={() => go('forward', { screen: 'vote' })}
            />
          );
        case 'vote': {
          // Either way of voting ends the same: one player out, or a tie.
          const outcome = {
            onBack: () => go('back', { screen: 'round' }),
            onEliminate: (index: number) => go('reveal', { game: eliminate(game, index), screen: 'eliminated', votes: [] }),
            onTie: (indexes: number[]) => {
              const next = tieVote(game, indexes);
              go('reveal', { game: next, screen: next.spared ? 'stalemate' : 'vote', votes: [] });
            },
          };
          // A fresh ballot (and selection) when a tie sends the vote to a revote.
          const key = game.runoff ? 'revote' : 'vote';
          if (state.voteMode === 'secret') {
            return (
              <SecretVote
                key={key}
                game={game}
                votes={state.votes}
                onVote={(player) => {
                  const votes = [...state.votes, player];
                  // The last vote goes straight to the count, with the room dimming first.
                  go(votes.length < voters(game).length ? 'forward' : 'reveal', { votes });
                }}
                {...outcome}
              />
            );
          }
          return <Vote key={key} game={game} {...outcome} />;
        }
        case 'eliminated':
          return (
            <Eliminated
              game={game}
              onGuess={(guess) => update({ game: submitMrWhiteGuess(game, guess) })}
              onNextRound={() => go('forward', { game: nextRound(game), screen: 'round', roundPosition: 0 })}
              // The verdict is where a game counts towards the night's scores.
              onResults={() => go('reveal', { screen: 'results', session: recordGame(state.session, game) })}
            />
          );
        case 'stalemate':
          return (
            <Stalemate
              game={game}
              onNextRound={() => go('forward', { game: nextRound(game), screen: 'round', roundPosition: 0 })}
            />
          );
        case 'results':
          return (
            <Results
              game={game}
              session={state.session}
              onPlayAgain={() => go('forward', { game: null, screen: 'setup' })}
              onEditPlayers={() => go('back', { game: null, screen: 'players' })}
              onHome={() => go('back', { game: null, screen: 'home', resumeScreen: null })}
            />
          );
      }
    }

    switch (screen) {
      case 'howto':
        return <HowToPlay onBack={() => go('back', { screen: 'home' })} />;
      case 'scores':
        return (
          <Scores
            session={state.session}
            seats={names}
            onBack={() => go('back', { screen: 'home' })}
            onReset={() => go('back', { session: EMPTY_SESSION, screen: 'home' })}
          />
        );
      case 'online':
        return (
          <Suspense fallback={<div className="screen"><main className="screen-body"><p className="meta center">Opening online rooms…</p></main></div>}>
            <Online onBack={() => go('back', { screen: 'home' })} />
          </Suspense>
        );
      case 'players':
        return (
          <Players
            names={names}
            onChange={(next) => update({ names: next })}
            onBack={() => go('back', { screen: 'home' })}
            onNext={() => go('forward', { screen: 'setup' })}
          />
        );
      case 'setup':
        return (
          <Setup
            playerCount={names.length}
            roleCounts={state.roleCounts}
            categoryIds={state.categoryIds}
            clueSeconds={state.clueSeconds}
            discussionSeconds={state.discussionSeconds}
            voteMode={state.voteMode}
            onRoleCounts={(roleCounts) => update({ roleCounts })}
            onCategories={(categoryIds) => update({ categoryIds })}
            onClueSeconds={(clueSeconds) => update({ clueSeconds })}
            onDiscussionSeconds={(discussionSeconds) => update({ discussionSeconds })}
            onVoteMode={(voteMode) => update({ voteMode })}
            onBack={() => go('back', { screen: 'players' })}
            onStart={startGame}
          />
        );
      default:
        return (
          <Home
            canContinue={game !== null && state.resumeScreen !== null}
            session={state.session}
            onScores={() => go('forward', { screen: 'scores' })}
            onContinue={() => go('forward', { screen: state.resumeScreen ?? 'home', resumeScreen: null })}
            onPassAndPlay={() => (game && !game.winner ? setConfirmingNewGame(true) : startNewGame())}
            onOnline={() => go('forward', { screen: 'online' })}
            onHowTo={() => go('forward', { screen: 'howto' })}
          />
        );
    }
  }

  return (
    <ThemeContext.Provider value={theme}>
      <Backdrop />
      <div className="top-controls">
        <button
          className="top-button"
          aria-label={`Switch to the ${THEME_NAMES[upcoming]} theme`}
          title={`${THEME_NAMES[upcoming]} theme`}
          onClick={(e) => {
            revealFrom(e.currentTarget);
            withTransition('theme', () => update({ theme: upcoming }));
          }}
        >
          <Icon name={THEME_ICONS[upcoming]} size={18} />
        </button>
        <button
          className="top-button"
          aria-label={state.muted ? 'Turn sound on' : 'Turn sound off'}
          onClick={() => update({ muted: !state.muted })}
        >
          <Icon name={state.muted ? 'mute' : 'sound'} size={18} />
        </button>
      </div>
      {renderScreen()}
      {game && !game.winner && GAME_SCREENS.includes(screen) && <div className="game-end-control">
        <button className="button ghost slim" onClick={() => setConfirmingEnd(true)}>End game</button>
      </div>}
      {confirmingEnd && <ConfirmDialog
        title="End this game?"
        text="This game will end without recording a winner. Your players and settings will be kept for a new game."
        confirmLabel="End game" cancelLabel="Keep playing"
        onCancel={() => setConfirmingEnd(false)}
        onConfirm={() => {
          setConfirmingEnd(false);
          go('back', { game: null, resumeScreen: null, screen: 'setup', votes: [], roundPosition: 0 });
        }}
      />}
      {confirmingNewGame && (
        <ConfirmDialog
          title="Abandon this game?"
          text="The game in progress will be lost, and everyone's secret word with it."
          confirmLabel="Start a new game"
          cancelLabel="Keep playing"
          onCancel={() => setConfirmingNewGame(false)}
          onConfirm={() => {
            setConfirmingNewGame(false);
            startNewGame();
          }}
        />
      )}
    </ThemeContext.Provider>
  );
}
