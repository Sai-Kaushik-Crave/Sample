import { flushSync } from 'react-dom';

/**
 * forward / back: pages glide left / right.
 * reveal: the room dims, then the next screen rises (eliminations, the verdict).
 * next / prev: the speaker stage slides like a carousel.
 * list: the page holds still while list rows glide to their new places.
 * theme: the new theme sweeps in as a circle from wherever revealFrom() points.
 */
export type TransitionKind = 'forward' | 'back' | 'reveal' | 'next' | 'prev' | 'list' | 'theme';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let active: ViewTransition | undefined;
let generation = 0;

/**
 * Applies a state update inside a View Transition, so the old and new screens
 * animate into each other. Falls back to an instant update where unsupported.
 */
export function withTransition(kind: TransitionKind, update: () => void): void {
  const ticket = ++generation;
  active?.skipTransition();
  const root = document.documentElement;
  const clean = () => {
    if (ticket !== generation) return;
    active = undefined;
    delete root.dataset.transition;
  };
  // A hidden page can't run one (it would only abort), so just apply the update.
  if (!('startViewTransition' in document) || reducedMotion() || document.visibilityState === 'hidden') {
    clean();
    update();
    return;
  }
  // From now on screens arrive through view transitions, so their own
  // mount animations are switched off (see styles.css).
  root.dataset.vt = '';
  root.dataset.transition = kind;
  const transition = document.startViewTransition(() => flushSync(update));
  active = transition;
  // A quick second tap skips the running transition, which rejects `ready`. The update
  // itself still applies, so there is nothing to handle.
  transition.ready.catch(() => {});
  transition.finished.then(clean, clean);
}

/** Centres the next 'theme' transition's circle on this element, sized to cover the screen. */
export function revealFrom(element: Element): void {
  const box = element.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const style = document.documentElement.style;
  style.setProperty('--reveal-x', `${x}px`);
  style.setProperty('--reveal-y', `${y}px`);
  style.setProperty('--reveal-r', `${radius}px`);
}
