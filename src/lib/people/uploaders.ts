import 'server-only';

import { and, asc, eq, inArray, isNull, or } from 'drizzle-orm';

import { getDb } from '@/db/client';
import { people, uploaders, type Person } from '@/db/schema';
import type { KarsUploaderInput, Uploader } from '@/lib/contract';
import { usedBy } from '@/lib/storage/limits';
import { Refused } from '@/lib/server/refused';

/** The names someone can be invited by. */
export function namesOf({ username, email }: Pick<Person, 'username' | 'email'>) {
  return [username, email].filter((name) => name !== null);
}

/** Someone who was invited by a username or email is remembered by id from their first visit. */
export async function canUpload(person: Person) {
  if (person.isAdmin) return { isAdmin: true, canUpload: true };
  const invites = await getDb()
    .select()
    .from(uploaders)
    .where(
      or(eq(uploaders.personId, person.id), and(isNull(uploaders.personId), inArray(uploaders.value, namesOf(person))))
    );
  if (invites.length && !invites.some((invite) => invite.personId)) {
    await getDb().update(uploaders).set({ personId: person.id }).where(eq(uploaders.id, invites[0]!.id));
  }
  return { isAdmin: false, canUpload: invites.length > 0 };
}

export async function listUploaders(): Promise<Uploader[]> {
  return getDb()
    .select({
      id: uploaders.id,
      value: uploaders.value,
      name: people.name,
      picture: people.picture,
      used: usedBy(uploaders.personId),
      storageMb: uploaders.storageMb
    })
    .from(uploaders)
    .leftJoin(people, eq(people.id, uploaders.personId))
    .orderBy(asc(uploaders.createdAt), asc(uploaders.id));
}

export async function addUploader(value: string) {
  const [admin] = await getDb()
    .select({ id: people.id })
    .from(people)
    .where(and(eq(people.isAdmin, true), or(eq(people.username, value), eq(people.email, value))));
  if (admin) throw new Refused('taken', 'Admins can already upload.');
  await getDb().insert(uploaders).values({ value }).onConflictDoNothing();
}

/** Everyone who was invited. `personId` is `null` until someone invited by name signs in. */
export async function listInvited() {
  return getDb().select({ personId: uploaders.personId, value: uploaders.value }).from(uploaders);
}

/** Lets someone upload before their first visit, or stops them. Their files stay. */
export async function setUploader(id: string, { canUpload: allowed, ...person }: KarsUploaderInput) {
  const names = namesOf(person);
  const theirs = or(eq(uploaders.personId, id), and(isNull(uploaders.personId), inArray(uploaders.value, names)));
  await getDb().transaction(async (transaction) => {
    if (!allowed) {
      await transaction.delete(uploaders).where(theirs);
      return;
    }
    await transaction
      .insert(people)
      .values({ id, ...person })
      .onConflictDoNothing();
    const [invite] = await transaction.select().from(uploaders).where(theirs).orderBy(asc(uploaders.personId)).limit(1);
    if (invite) {
      await transaction.update(uploaders).set({ personId: id }).where(eq(uploaders.id, invite.id));
      return;
    }
    const [value] = names;
    // Someone else had this name when they were invited. They are known by id now.
    await transaction.update(uploaders).set({ value: uploaders.personId }).where(eq(uploaders.value, value!));
    await transaction.insert(uploaders).values({ value: value!, personId: id });
  });
}

/** `null` gives them the limit for everybody again. */
export async function limitUploader(id: string, storageMb: number | null) {
  await getDb().update(uploaders).set({ storageMb }).where(eq(uploaders.id, id));
}

/** They can't upload any more. Their files stay. */
export async function removeUploader(id: string) {
  await getDb().delete(uploaders).where(eq(uploaders.id, id));
}
