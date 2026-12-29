import 'server-only';

import { and, asc, desc, eq, inArray, isNotNull } from 'drizzle-orm';

import { getDb } from '@/db/client';
import { files, requests, wants, type StoredFile, type StoredRequest, type StoredWant } from '@/db/schema';
import type { AddRequestInput, ChangeRequestInput, RequestItem } from '@/lib/contract';
import { withFreeCode } from '@/lib/files/codes';
import { endOf } from '@/lib/lifetime';
import { getSettings, hostOf } from '@/lib/people/settings';
import { notFound } from '@/lib/server/refused';
import { deleteFiles } from '@/lib/storage/cleanup';

export type WantRow = { want: StoredWant; file: StoredFile | null };

/** What each request asks for, in order, with the file that was sent. */
export async function findWants(requestIds: string[]): Promise<WantRow[]> {
  if (!requestIds.length) return [];
  return getDb()
    .select({ want: wants, file: files })
    .from(wants)
    .leftJoin(files, and(eq(files.wantId, wants.id), isNotNull(files.sentAt)))
    .where(inArray(wants.requestId, requestIds))
    .orderBy(asc(wants.place));
}

function toRequest(
  { id, name, domain, code, lifetime, endsAt, createdAt }: StoredRequest,
  rows: WantRow[]
): RequestItem {
  return {
    id,
    name,
    link: `${hostOf(domain)}/ask/${code}`,
    encrypted: true,
    lifetime,
    endsAt: endsAt?.toISOString() ?? null,
    wants: rows
      .filter(({ want }) => want.requestId === id)
      .map(({ want, file }) => ({
        id: want.id,
        name: want.name,
        kind: want.kind,
        file: file && { name: file.name, type: file.type, size: file.size, salt: file.salt! }
      })),
    createdAt: createdAt.toISOString()
  };
}

export async function listRequests(personId: string): Promise<RequestItem[]> {
  const mine = await getDb()
    .select()
    .from(requests)
    .where(eq(requests.personId, personId))
    .orderBy(desc(requests.createdAt));
  const rows = await findWants(mine.map(({ id }) => id));
  return mine.map((request) => toRequest(request, rows));
}

export async function addRequest(
  personId: string,
  { name, lifetime, wants: wanted }: AddRequestInput
): Promise<RequestItem> {
  const { domain, linkStyle } = await getSettings(personId);
  // Anyone who opens the link can send, so nobody may guess it from the name.
  const style = linkStyle === 'name' ? 'short' : linkStyle;
  const request = await withFreeCode(style, (codeFor) =>
    getDb().transaction(async (tx) => {
      const [added] = await tx
        .insert(requests)
        .values({ personId, name, domain, lifetime, code: codeFor(name), endsAt: endOf(lifetime) })
        .returning();
      await tx.insert(wants).values(wanted.map((want, place) => ({ ...want, place, requestId: added!.id })));
      return added!;
    })
  );
  return toRequest(request, await findWants([request.id]));
}

function isOwn(personId: string, id: string) {
  return and(eq(requests.id, id), eq(requests.personId, personId));
}

export async function changeRequest(personId: string, id: string, change: ChangeRequestInput) {
  const next = { ...change, ...(change.lifetime ? { endsAt: endOf(change.lifetime) } : {}) };
  if (Object.keys(next).length) await getDb().update(requests).set(next).where(isOwn(personId, id));
}

/** Deletes a request with everything that was sent to it. */
export async function removeRequest(personId: string, id: string) {
  const theirs = getDb()
    .select({ id: wants.id })
    .from(wants)
    .innerJoin(requests, eq(requests.id, wants.requestId))
    .where(isOwn(personId, id));
  await deleteFiles(inArray(files.wantId, theirs));
  await getDb().delete(requests).where(isOwn(personId, id));
}

/** The file that was sent for one thing, for whoever asked. */
export async function findSentFile(personId: string, wantId: string) {
  const [file] = await getDb()
    .select()
    .from(files)
    .where(and(eq(files.wantId, wantId), eq(files.personId, personId), isNotNull(files.sentAt)));
  return file ?? notFound();
}
