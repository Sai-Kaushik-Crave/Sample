import { afterEach, expect, it, vi } from 'vitest';

vi.mock('react-dom', () => ({ flushSync: (fn: () => void) => fn() }));

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
}

it('does not let an interrupted transition clear the newer transition', async () => {
  const dataset: Record<string, string> = {};
  const pending: { finish: ReturnType<typeof deferred>; skipTransition: ReturnType<typeof vi.fn> }[] = [];
  vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
  vi.stubGlobal('document', {
    documentElement: { dataset }, visibilityState: 'visible',
    startViewTransition: (update: () => void) => {
      update();
      const finish = deferred();
      const skipTransition = vi.fn();
      pending.push({ finish, skipTransition });
      return { finished: finish.promise, ready: Promise.resolve(), skipTransition };
    },
  });
  const { withTransition } = await import('./transitions');
  const update = vi.fn();
  withTransition('forward', update);
  withTransition('forward', update);
  expect(pending[0].skipTransition).toHaveBeenCalledOnce();
  pending[0].finish.resolve();
  await Promise.resolve();
  expect(dataset.transition).toBe('forward');
  pending[1].finish.resolve();
  await Promise.resolve();
  expect(dataset.transition).toBeUndefined();
  expect(update).toHaveBeenCalledTimes(2);
});

it.each(['reduced', 'hidden', 'unsupported'])('updates immediately when %s', async (mode) => {
  const start = vi.fn();
  vi.stubGlobal('window', { matchMedia: () => ({ matches: mode === 'reduced' }) });
  vi.stubGlobal('document', {
    documentElement: { dataset: {} }, visibilityState: mode === 'hidden' ? 'hidden' : 'visible',
    ...(mode === 'unsupported' ? {} : { startViewTransition: start }),
  });
  const { withTransition } = await import('./transitions');
  const update = vi.fn();
  withTransition('theme', update);
  expect(update).toHaveBeenCalledOnce();
  expect(start).not.toHaveBeenCalled();
});
