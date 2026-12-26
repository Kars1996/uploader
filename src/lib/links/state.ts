import 'server-only';

import { and, eq, gt, inArray, isNotNull, isNull, or } from 'drizzle-orm';
import { headers } from 'next/headers';
import { cache } from 'react';

import { getDb } from '@/db/client';
import { files, guests, type Person, type StoredFile } from '@/db/schema';
import { findPerson } from '@/lib/auth/session';
import type { LinkState } from '@/lib/contract';
import { env } from '@/lib/env';
import { namesOf } from '@/lib/people/uploaders';
import { addressOf, createLimit } from '@/lib/server/limits';

import { hasPassword, readOpen } from './grants';

/** Stops someone who tries codes until one works. */
const misses = createLimit({ most: 60, minutes: 10 });

/** Finds the file at a link. A file whose last open was used is still found, for the person who used it. */
export const findLink = cache(async (code: string): Promise<StoredFile | null> => {
  const visitor = addressOf(await headers());
  if (!misses.left(visitor)) return null;
  const [file] = await getDb()
    .select()
    .from(files)
    .where(and(eq(files.code, code), or(isNull(files.endsAt), gt(files.endsAt, new Date()))));
  if (!file) misses.count(visitor);
  return file ?? null;
});

/** Someone invited by a username or email is remembered by id from the first time they open it. */
async function isGuest(file: StoredFile, person: Person) {
  const names = namesOf(person);
  const unclaimed = and(isNull(guests.personId), inArray(guests.value, names));
  const [known] = await getDb()
    .select({ value: guests.value, personId: guests.personId })
    .from(guests)
    .where(and(eq(guests.fileId, file.id), or(eq(guests.personId, person.id), unclaimed)))
    .orderBy(isNotNull(guests.personId))
    .limit(1);
  if (known && !known.personId) {
    await getDb()
      .update(guests)
      .set({ personId: person.id })
      .where(and(eq(guests.fileId, file.id), eq(guests.value, known.value)));
  }
  return Boolean(known);
}

export function openState(file: StoredFile, isLast = false): LinkState {
  const { name, type, size, encrypted, width, height, code } = file;
  return { status: 'open', file: { name, type, size, encrypted, width, height, raw: `/raw/${code}`, isLast } };
}

/** What this visitor may do with a file. Everything that shows or sends a file for a link asks here. */
export async function readState(file: StoredFile | null): Promise<LinkState> {
  if (!file) return { status: 'gone' };
  const person = await findPerson();
  if (person?.id === file.personId && !file.closedAt) return openState(file);

  const opened = file.openLimit === null ? null : await readOpen(file);
  if (file.closedAt && !opened) return { status: 'gone' };

  if (file.audience === 'password' && !(await hasPassword(file))) return { status: 'password' };
  if (file.audience === 'invited') {
    // Sign-in only works on the app's own address, so the link opens there from now on.
    const signIn = `${env.url}/login?to=/${file.code}`;
    if (!person) return { status: 'signed_out', signIn };
    if (!(await isGuest(file, person))) return { status: 'not_invited', signIn: `${signIn}&other` };
  }

  if (file.openLimit !== null && !opened) return { status: 'limited', opensLeft: file.openLimit - file.opens };
  return openState(file, opened?.isLast);
}

export async function getLinkState(code: string): Promise<LinkState> {
  return readState(await findLink(code));
}
