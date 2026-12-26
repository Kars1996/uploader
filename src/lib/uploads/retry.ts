import { ApiError } from '@/lib/api';

const PAUSES_MS = [1000, 2000, 4000, 8000, 15_000];

export type Pause = (ms: number, signal: AbortSignal) => Promise<void>;

function waitFor(listen: (done: () => void) => () => void, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const stop = listen(finish);
    signal.addEventListener('abort', finish, { once: true });

    function finish() {
      stop();
      signal.removeEventListener('abort', finish);
      if (signal.aborted) reject(signal.reason);
      else resolve();
    }
  });
}

/** Waits, and goes on waiting while the device is offline, so no try is lost on that. */
export async function pauseUntilOnline(ms: number, signal: AbortSignal) {
  await waitFor((done) => {
    const timer = setTimeout(done, ms);
    return () => clearTimeout(timer);
  }, signal);
  if (navigator.onLine) return;
  await waitFor((done) => {
    addEventListener('online', done);
    return () => removeEventListener('online', done);
  }, signal);
}

function canPass(error: unknown) {
  return error instanceof ApiError && (error.code === 'server_error' || error.code === 'too_many_tries');
}

/** Tries again after network errors, server errors and "slow down". Other refusals stay refusals. */
export async function withRetries<Result>(work: () => Promise<Result>, signal: AbortSignal, pause: Pause) {
  for (let failures = 0; ; failures += 1) {
    signal.throwIfAborted();
    try {
      return await work();
    } catch (error) {
      const ms = PAUSES_MS[failures];
      if (signal.aborted || ms === undefined || !canPass(error)) throw error;
      await pause(ms, signal);
    }
  }
}
