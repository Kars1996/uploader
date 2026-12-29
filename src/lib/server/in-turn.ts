import 'server-only';

const last = new Map<string, Promise<unknown>>();

/** Runs one piece of work at a time for each key. It waits in memory, because one process serves the whole app. */
export async function inTurn<Result>(key: string, work: () => Promise<Result>): Promise<Result> {
  const before = last.get(key);
  const mine = Promise.resolve(before?.catch(() => {})).then(work);
  last.set(key, mine);
  try {
    return await mine;
  } finally {
    if (last.get(key) === mine) last.delete(key);
  }
}
