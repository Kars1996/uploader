import 'server-only';

import { and, eq, gt, inArray, isNull, ne, or } from 'drizzle-orm';
import { cache } from 'react';

import { getDb } from '@/db/client';
import { files, people, requests, wants, type StoredRequest } from '@/db/schema';
import type { AskState, SendInput, StartedUpload } from '@/lib/contract';
import { checkComplete, checkSecret, createUpload, writeUpload, type UploadPart } from '@/lib/files/uploads';
import { findByCode } from '@/lib/links/find-by-code';
import { canUpload } from '@/lib/people/uploaders';
import { inTurn } from '@/lib/server/in-turn';
import { notFound, Refused } from '@/lib/server/refused';
import { deleteFiles } from '@/lib/storage/cleanup';
import { checkRoom } from '@/lib/storage/limits';

import { findWants } from './requests';

export type Asked = { request: StoredRequest; from: string };

/** Finds the request at a link, until the link closes or the person who asked can't upload any more. */
export const findAsk = cache(async (code: string): Promise<Asked | null> => {
  const found = await findByCode(() =>
    getDb()
      .select({ request: requests, person: people })
      .from(requests)
      .innerJoin(people, eq(people.id, requests.personId))
      .where(and(eq(requests.code, code), or(isNull(requests.endsAt), gt(requests.endsAt, new Date()))))
  );
  if (!found || !(await canUpload(found.person)).canUpload) return null;
  return { request: found.request, from: found.person.name };
});

export async function readAsk(code: string): Promise<AskState | null> {
  const asked = await findAsk(code);
  if (!asked) return null;
  const rows = await findWants([asked.request.id]);
  return {
    from: asked.from,
    wants: rows.map(({ want: { id, name, kind }, file }) => ({ id, name, kind, isSent: file !== null }))
  };
}

/** Starts sending one thing. It takes the place of what was sent for it before, once all of it is here. */
export async function startSending({ request, from }: Asked, input: SendInput): Promise<StartedUpload> {
  const { wantId, ...upload } = input;
  const { personId } = request;
  // Two that start together would both get the last of the space.
  return inTurn(personId, async () => {
    const found = (await findWants([request.id])).find(({ want }) => want.id === wantId) ?? notFound();
    const { kind } = found.want;
    checkSecret({ kind, encrypted: true, size: input.size });
    // Whoever has the link can only fill the space of one unfinished upload for each thing.
    await deleteFiles(and(eq(files.wantId, wantId), isNull(files.sentAt))!);
    await checkRoom({ personId, size: input.size, freed: found.file?.size }).catch((error: unknown) => {
      if (error instanceof Refused && error.code === 'full') {
        throw new Refused('full', `${from} has no room for this. Tell them.`);
      }
      throw error;
    });
    return createUpload({ ...upload, wantId, personId, kind, encrypted: true });
  });
}

function isSending({ request }: Asked, id: string) {
  const asked = getDb().select({ id: wants.id }).from(wants).where(eq(wants.requestId, request.id));
  return and(eq(files.id, id), inArray(files.wantId, asked))!;
}

async function findSending(asked: Asked, id: string) {
  const [upload] = await getDb().select().from(files).where(isSending(asked, id));
  return upload ?? notFound();
}

export async function sendPart(asked: Asked, id: string, part: UploadPart) {
  await writeUpload(await findSending(asked, id), part);
}

export async function cancelSending(asked: Asked, id: string) {
  await inTurn(asked.request.personId, () => deleteFiles(and(isSending(asked, id), isNull(files.sentAt))!));
}

export async function finishSending(asked: Asked, id: string) {
  await inTurn(asked.request.personId, async () => {
    const upload = await findSending(asked, id);
    // The answer to an earlier try may have been lost on the way.
    if (upload.sentAt) return;
    await checkComplete(upload);
    const before = and(eq(files.wantId, upload.wantId!), ne(files.id, id))!;
    await getDb().transaction(async (tx) => {
      await tx.update(files).set({ sentAt: null }).where(before);
      await tx.update(files).set({ sentAt: new Date() }).where(eq(files.id, id));
    });
    await deleteFiles(before);
  });
}
