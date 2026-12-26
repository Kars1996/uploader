import 'server-only';

import { and, asc, eq, sql } from 'drizzle-orm';

import { getDb } from '@/db/client';
import { folders } from '@/db/schema';
import type { Folder } from '@/lib/contract';
import { notFound, Refused } from '@/lib/server/refused';

const shown = { id: folders.id, name: folders.name };

function isOwn(personId: string, id: string) {
  return and(eq(folders.id, id), eq(folders.personId, personId));
}

/** `id` is the folder that may keep the name. */
async function checkName(personId: string, name: string, id?: string) {
  const [taken] = await getDb()
    .select({ id: folders.id })
    .from(folders)
    .where(and(eq(folders.personId, personId), eq(sql`lower(${folders.name})`, name.toLowerCase())));
  if (taken && taken.id !== id) throw new Refused('taken', 'You already have a folder with that name.');
}

export async function listFolders(personId: string): Promise<Folder[]> {
  return getDb()
    .select(shown)
    .from(folders)
    .where(eq(folders.personId, personId))
    .orderBy(asc(sql`lower(${folders.name})`));
}

export async function addFolder(personId: string, name: string): Promise<Folder> {
  await checkName(personId, name);
  const [folder] = await getDb().insert(folders).values({ personId, name }).returning(shown);
  return folder!;
}

export async function renameFolder(personId: string, id: string, name: string): Promise<Folder> {
  await checkName(personId, name, id);
  const [folder] = await getDb().update(folders).set({ name }).where(isOwn(personId, id)).returning(shown);
  return folder ?? notFound();
}

/** The files stay, without a folder. */
export async function removeFolder(personId: string, id: string) {
  await getDb().delete(folders).where(isOwn(personId, id));
}
