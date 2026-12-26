import 'server-only';

import { and, eq } from 'drizzle-orm';

import { GUESTS_MAX, LIFETIME_MS, type Lifetime } from '@/constants';
import { getDb } from '@/db/client';
import { files, folders, guests } from '@/db/schema';
import type { ChangeFileInput } from '@/lib/contract';
import { makePassword } from '@/lib/passwords';
import { notFound, Refused } from '@/lib/server/refused';
import { seal } from '@/lib/server/secret';

import { findOwnFile, isOwn, toItem } from './items';

export function endOf(lifetime: Lifetime) {
  const lasts = LIFETIME_MS[lifetime];
  return lasts === null ? null : new Date(Date.now() + lasts);
}

export async function checkFolder(personId: string, folderId: string | null | undefined) {
  if (!folderId) return;
  const [found] = await getDb()
    .select({ id: folders.id })
    .from(folders)
    .where(and(eq(folders.id, folderId), eq(folders.personId, personId)));
  if (!found) throw new Refused('not_found', 'That folder was deleted.');
}

export async function changeFile(personId: string, id: string, change: ChangeFileInput) {
  const file = await findOwnFile(personId, id);
  await checkFolder(personId, change.folderId);
  const { password, ...rest } = change;
  const needsPassword = change.audience === 'password' && !file.sealedPassword;
  const next = {
    ...rest,
    ...(password || needsPassword ? { sealedPassword: seal(password ?? makePassword()) } : {}),
    ...(change.lifetime ? { endsAt: endOf(change.lifetime) } : {}),
    // A new limit counts from now.
    ...(change.openLimit === undefined ? {} : { opens: 0 })
  };
  if (!Object.keys(next).length) return toItem(file);
  const [changed] = await getDb().update(files).set(next).where(isOwn(personId, id)).returning();
  return toItem(changed ?? notFound());
}

export async function addGuest(personId: string, id: string, value: string) {
  const file = await findOwnFile(personId, id);
  const invited = await getDb().$count(guests, eq(guests.fileId, id));
  if (invited >= GUESTS_MAX) throw new Refused('bad_request', `You can invite ${GUESTS_MAX} people to a file.`);
  await getDb().insert(guests).values({ fileId: id, value }).onConflictDoNothing();
  return toItem(file);
}

export async function removeGuest(personId: string, id: string, value: string) {
  const file = await findOwnFile(personId, id);
  await getDb()
    .delete(guests)
    .where(and(eq(guests.fileId, id), eq(guests.value, value)));
  return toItem(file);
}
