import 'server-only';

import { and, asc, eq, exists } from 'drizzle-orm';

import { getDb } from '@/db/client';
import { files, people, type Person, type StoredFile } from '@/db/schema';
import type { StaffFile, StaffFilePage, StaffPerson } from '@/lib/contract';
import { hostOf } from '@/lib/people/settings';
import { notFound } from '@/lib/server/refused';

import { findPage, isLive } from './items';

function toStaffFile(file: StoredFile, { id, name, username, picture }: Person): StaffFile {
  return {
    id: file.id,
    kind: file.kind,
    name: file.name,
    type: file.type,
    size: file.size,
    link: `${hostOf(file.domain)}/${file.code}`,
    audience: file.audience,
    endsAt: file.endsAt?.toISOString() ?? null,
    openLimit: file.openLimit,
    opens: file.opens,
    encrypted: file.encrypted,
    width: file.width,
    height: file.height,
    thumb: file.hasThumb ? `/api/admin/files/${file.id}/thumb` : null,
    createdAt: file.createdAt.toISOString(),
    person: { id, name, username, picture }
  };
}

type Wanted = { person?: string; word?: string; after?: string };

export async function listEveryonesFiles({ person, word, after }: Wanted): Promise<StaffFilePage> {
  const which = and(isLive(), person ? eq(files.personId, person) : undefined);
  const { rows, next } = await findPage({ which, word, after });
  return { files: rows.map((row) => toStaffFile(row.file, row.person)), next };
}

export async function listPeopleWithFiles(): Promise<StaffPerson[]> {
  const db = getDb();
  const theirs = db
    .select()
    .from(files)
    .where(and(eq(files.personId, people.id), isLive()));
  return db
    .select({ id: people.id, name: people.name, username: people.username, picture: people.picture })
    .from(people)
    .where(exists(theirs))
    .orderBy(asc(people.name));
}

/** For an admin who opens a file. It does not count as an open. */
export async function findAnyFile(id: string) {
  const [file] = await getDb()
    .select()
    .from(files)
    .where(and(eq(files.id, id), isLive()));
  return file ?? notFound();
}
