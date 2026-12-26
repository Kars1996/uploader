import 'server-only';

import { env } from '@/lib/env';

type Counted = { count: number; until: number };

type LimitOptions = { most: number; minutes: number };

const MOST_KEYS = 50_000;

/** Counts in memory, which is enough because one process serves the whole app. */
export function createLimit({ most, minutes }: LimitOptions) {
  const counted = new Map<string, Counted>();

  function read(key: string) {
    const found = counted.get(key);
    return found && found.until > Date.now() ? found : null;
  }

  function left(key: string) {
    return Math.max(0, most - (read(key)?.count ?? 0));
  }

  /** Returns how many are left after this one. */
  function count(key: string) {
    const found = read(key) ?? { count: 0, until: Date.now() + minutes * 60_000 };
    counted.delete(key);
    counted.set(key, { ...found, count: found.count + 1 });
    if (counted.size > MOST_KEYS) counted.delete(counted.keys().next().value!);
    return left(key);
  }

  return { left, count, clear: (key: string) => void counted.delete(key) };
}

/** The visitor's address. A proxy adds the address it saw at the end of `x-forwarded-for`. */
export function addressOf(headers: Headers) {
  const named = env.ipHeader && headers.get(env.ipHeader);
  return named || headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown';
}
