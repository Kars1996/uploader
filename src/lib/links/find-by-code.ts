import 'server-only';

import { headers } from 'next/headers';

import { addressOf, createLimit } from '@/lib/server/limits';

const misses = createLimit({ most: 60, minutes: 10 });

/** Runs a search by code, and stops someone who tries codes until one works. */
export async function findByCode<Found>(search: () => Promise<Found[]>): Promise<Found | null> {
  const visitor = addressOf(await headers());
  if (!misses.left(visitor)) return null;
  const [found] = await search();
  if (!found) misses.count(visitor);
  return found ?? null;
}
