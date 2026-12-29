import 'server-only';

import { and, asc, desc, eq, gt, ilike, inArray, isNotNull, isNull, lt, or, type SQL } from 'drizzle-orm';

import { PAGE_SIZE } from '@/constants';
import { getDb } from '@/db/client';
import { files, guests, people, type StoredFile } from '@/db/schema';
import type { FileItem, FilePage, Guest } from '@/lib/contract';
import { hostOf } from '@/lib/people/settings';
import { isId } from '@/lib/server/ids';
import { notFound } from '@/lib/server/refused';
import { unseal } from '@/lib/server/secret';
import { deleteFiles } from '@/lib/storage/cleanup';

/** Files that are finished and not past their time. A secret that had its last open stays, without its text. */
function isListed() {
  return and(
    isNotNull(files.code),
    or(isNull(files.closedAt), eq(files.kind, 'secret')),
    or(isNull(files.endsAt), gt(files.endsAt, new Date()))
  )!;
}

/** Files that can be opened. Cleaning up runs only each minute, so every query asks this too. */
export function isLive() {
  return and(isListed(), isNull(files.closedAt))!;
}

async function guestsOf(ids: string[]) {
  if (!ids.length) return new Map<string, Guest[]>();
  const rows = await getDb()
    .select({ fileId: guests.fileId, value: guests.value, name: people.name, picture: people.picture })
    .from(guests)
    .leftJoin(
      people,
      or(eq(people.id, guests.personId), and(isNull(guests.personId), eq(people.username, guests.value)))
    )
    .where(inArray(guests.fileId, ids))
    .orderBy(asc(guests.createdAt), asc(guests.value));
  const byFile = new Map<string, Guest[]>();
  for (const { fileId, ...guest } of rows) byFile.set(fileId, [...(byFile.get(fileId) ?? []), guest]);
  return byFile;
}

async function toItems(rows: StoredFile[]): Promise<FileItem[]> {
  const invited = await guestsOf(rows.map(({ id }) => id));
  return rows.map((file) => ({
    id: file.id,
    kind: file.kind,
    name: file.name,
    type: file.type,
    size: file.size,
    link: `${hostOf(file.domain)}/${file.code}`,
    folderId: file.folderId,
    audience: file.audience,
    password: file.sealedPassword && unseal(file.sealedPassword),
    guests: invited.get(file.id) ?? [],
    lifetime: file.lifetime,
    endsAt: file.endsAt?.toISOString() ?? null,
    openLimit: file.openLimit,
    opens: file.opens,
    closedAt: file.closedAt?.toISOString() ?? null,
    encrypted: file.encrypted,
    embed: file.embed,
    width: file.width,
    height: file.height,
    thumb: file.hasThumb ? `/api/files/${file.id}/thumb` : null,
    createdAt: file.createdAt.toISOString()
  }));
}

export async function toItem(file: StoredFile) {
  const [item] = await toItems([file]);
  return item!;
}

export function isOwn(personId: string, id: string) {
  return and(eq(files.id, id), eq(files.personId, personId), isLive())!;
}

export async function findOwnFile(personId: string, id: string) {
  const [file] = await getDb().select().from(files).where(isOwn(personId, id));
  return file ?? notFound();
}

export async function deleteOwnFile(personId: string, id: string) {
  await deleteFiles(and(eq(files.id, id), eq(files.personId, personId), isListed())!);
}

function readCursor(after: string): SQL | undefined {
  const [time = '', id = ''] = after.split('_');
  const createdAt = new Date(time);
  if (Number.isNaN(createdAt.getTime()) || !isId(id)) return undefined;
  return or(lt(files.createdAt, createdAt), and(eq(files.createdAt, createdAt), lt(files.id, id)));
}

type Wanted = { which: SQL | undefined; word?: string; after?: string };

/** One page of files, the newest first, with whoever uploaded each. */
export async function findPage({ which, word, after }: Wanted) {
  const text = word?.trim().replace(/[\\%_]/g, '\\$&');
  const rows = await getDb()
    .select({ file: files, person: people })
    .from(files)
    .innerJoin(people, eq(people.id, files.personId))
    .where(and(which, text ? ilike(files.name, `%${text}%`) : undefined, after ? readCursor(after) : undefined))
    .orderBy(desc(files.createdAt), desc(files.id))
    .limit(PAGE_SIZE + 1);
  const page = rows.slice(0, PAGE_SIZE);
  const last = page.at(-1)?.file;
  return {
    rows: page,
    next: rows.length > PAGE_SIZE && last ? `${last.createdAt.toISOString()}_${last.id}` : null
  };
}

type OwnWanted = Omit<Wanted, 'which'> & { folder?: string };

export async function listFiles(personId: string, { folder, word, after }: OwnWanted): Promise<FilePage> {
  const which = and(isListed(), eq(files.personId, personId), folder ? eq(files.folderId, folder) : undefined);
  const { rows, next } = await findPage({ which, word, after });
  return { files: await toItems(rows.map(({ file }) => file)), next };
}
