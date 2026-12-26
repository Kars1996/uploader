import 'server-only';

import { eq, sql, type AnyColumn, type SQLWrapper } from 'drizzle-orm';

import { getDb } from '@/db/client';
import { files, limits, people, uploaders } from '@/db/schema';
import type { ChangeLimitsInput, Limits } from '@/lib/contract';
import { isAdmin } from '@/lib/people/admins';
import { Refused } from '@/lib/server/refused';

import { hasDiskSpace } from './disk';

const MB = 1024 * 1024;

/** Bytes of everything someone keeps here, with the uploads that are still running. */
export function usedBy(personId: AnyColumn | SQLWrapper) {
  return sql<number>`(select coalesce(sum(${files.size}), 0) from ${files} where ${files.personId} = ${personId})`.mapWith(
    Number
  );
}

export async function getLimits(): Promise<Limits> {
  const [found] = await getDb().select({ fileMb: limits.fileMb, storageMb: limits.storageMb }).from(limits);
  if (found) return found;
  await getDb().insert(limits).values({}).onConflictDoNothing();
  return getLimits();
}

export async function changeLimits(change: ChangeLimitsInput) {
  await getLimits();
  if (Object.keys(change).length) await getDb().update(limits).set(change);
  return getLimits();
}

function sayMb(size: number) {
  return size >= 1024 ? `${size / 1024} GB` : `${size} MB`;
}

type Room = {
  personId: string;
  size: number;
  /** Bytes of a file that this one takes the place of. */
  freed?: number;
};

/** Refuses a file that is over a limit. Returns the most bytes the file may have. */
export async function checkRoom({ personId, size, freed = 0 }: Room) {
  const { fileMb, storageMb } = await getLimits();
  const [found] = await getDb()
    .select({ person: people, ownMb: uploaders.storageMb, used: usedBy(people.id) })
    .from(people)
    .leftJoin(uploaders, eq(uploaders.personId, people.id))
    .where(eq(people.id, personId));

  const mostMb = found && isAdmin(found.person) ? 0 : (found?.ownMb ?? storageMb);
  const left = mostMb ? mostMb * MB - ((found?.used ?? 0) - freed) : Infinity;
  if (size > fileMb * MB) throw new Refused('too_big', `That file is too big. The most is ${sayMb(fileMb)}.`);
  if (size > left) throw new Refused('full', `You can keep ${sayMb(mostMb)} here. Delete a file to make room.`);
  if (!(await hasDiskSpace(size))) throw new Refused('full', 'The server is full. Tell the person who runs it.');
  return Math.max(0, Math.min(fileMb * MB, left));
}
