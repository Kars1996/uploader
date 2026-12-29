import 'server-only';

import { randomUUID } from 'node:crypto';

import { and, eq, isNull } from 'drizzle-orm';

import { PART_SIZE, SECRET_MAX, TAG_SIZE, type Kind } from '@/constants';
import { getDb } from '@/db/client';
import { files, guests, type StoredFile } from '@/db/schema';
import type { StartedUpload, StartUploadInput } from '@/lib/contract';
import { endOf } from '@/lib/lifetime';
import { makePassword } from '@/lib/passwords';
import { getSettings } from '@/lib/people/settings';
import { notFound, Refused } from '@/lib/server/refused';
import { seal } from '@/lib/server/secret';
import { deleteFiles } from '@/lib/storage/cleanup';
import { createFile, removeFromDisk, sizeOnDisk, writePart } from '@/lib/storage/disk';
import { checkRoom } from '@/lib/storage/limits';
import { cleanPicture, readPicture } from '@/lib/storage/pictures';
import { cleanType } from '@/lib/storage/types';

import { checkFolder } from './change';
import { withFreeCode } from './codes';
import { findOwnFile, toItem } from './items';

// A letter takes up to four bytes.
const SECRET_BYTES = SECRET_MAX * 4;

/** A secret is shown whole on a page, so it has to stay small. */
export function checkSecret({ kind, encrypted, size }: { kind: Kind; encrypted: boolean; size: number }) {
  if (kind !== 'secret') return;
  if (!encrypted) throw new Refused('bad_request', 'A secret has to be encrypted.');
  if (size > SECRET_BYTES) throw new Refused('too_big', 'That secret is too long.');
}

/** Makes an empty file on the disk and its row. The parts come next. */
export async function createUpload(upload: Omit<typeof files.$inferInsert, 'id'>): Promise<StartedUpload> {
  const id = randomUUID();
  await createFile(id);
  await getDb()
    .insert(files)
    .values({ ...upload, id, type: cleanType(upload.type) });
  return { id, partSize: PART_SIZE };
}

export async function startUpload(personId: string, input: StartUploadInput): Promise<StartedUpload> {
  checkSecret(input);
  await checkFolder(personId, input.folderId);
  const replaced = input.replaces ? await findOwnFile(personId, input.replaces) : null;
  await checkRoom({ personId, size: input.size, freed: replaced?.size });
  const { replaces, ...upload } = input;
  return createUpload({
    ...upload,
    personId,
    sealedPassword: input.audience === 'password' ? seal(makePassword()) : null,
    replacesId: replaces
  });
}

/** An upload of someone's own. What was sent to their requests is not. */
function isUpload(personId: string, id: string) {
  return and(eq(files.id, id), eq(files.personId, personId), isNull(files.wantId))!;
}

async function findUpload(personId: string, id: string) {
  const [upload] = await getDb().select().from(files).where(isUpload(personId, id));
  return upload ?? notFound();
}

export type UploadPart = { part: number; body: ReadableStream<Uint8Array> | null };

export async function writeUpload({ id, encrypted, size, code, sentAt }: StoredFile, { part, body }: UploadPart) {
  if (code || sentAt) throw new Refused('bad_request', 'That upload is already finished.');
  const partSize = PART_SIZE + (encrypted ? TAG_SIZE : 0);
  const from = part * partSize;
  if (!body || from >= size) throw new Refused('bad_request', 'That part is not in this file.');
  await writePart({ id, from, size: Math.min(partSize, size - from), body });
}

export async function savePart(personId: string, id: string, part: UploadPart) {
  await writeUpload(await findUpload(personId, id), part);
}

export async function cancelUpload(personId: string, id: string) {
  await deleteFiles(and(isUpload(personId, id), isNull(files.code))!);
}

/** What a file keeps when another one takes its place. */
function keptFrom(old: StoredFile) {
  const { folderId, audience, sealedPassword, lifetime, endsAt, openLimit, opens, embed, name, createdAt } = old;
  return { folderId, audience, sealedPassword, lifetime, endsAt, openLimit, opens, embed, name, createdAt };
}

/** Gives the file its link. Until then nobody can open it. */
async function publish(upload: StoredFile, change: Partial<StoredFile>) {
  const { domain, linkStyle } = await getSettings(upload.personId);
  return withFreeCode(linkStyle, (codeFor) =>
    getDb().transaction(async (tx) => {
      const [old] = upload.replacesId
        ? await tx.select().from(files).where(eq(files.id, upload.replacesId)).for('update')
        : [];
      const kept = old ? keptFrom(old) : {};
      const code = codeFor(old?.name ?? upload.name);
      const [file] = await tx
        .update(files)
        .set({ ...change, ...kept, code, domain, replacesId: null })
        .where(and(eq(files.id, upload.id), isNull(files.code)))
        .returning();
      if (file && old) {
        await tx.update(guests).set({ fileId: file.id }).where(eq(guests.fileId, old.id));
        await tx.delete(files).where(eq(files.id, old.id));
      }
      return { file: file ?? notFound(), oldId: old?.id };
    })
  );
}

export async function finishStored(upload: StoredFile) {
  const { id, type, encrypted, personId } = upload;
  const change: Partial<StoredFile> = { endsAt: endOf(upload.lifetime), createdAt: new Date() };
  if (!encrypted) {
    if ((await getSettings(personId)).removeLocation) await cleanPicture(id, type);
    const picture = await readPicture(id, type);
    if (picture) Object.assign(change, { ...picture, hasThumb: true });
  }
  const { file, oldId } = await publish(upload, change);
  if (oldId) await removeFromDisk(oldId);
  return file;
}

export async function checkComplete({ id, size }: StoredFile) {
  if ((await sizeOnDisk(id)) !== size) throw new Refused('bad_request', 'The upload is not complete.');
}

export async function finishUpload(personId: string, id: string) {
  const upload = await findUpload(personId, id);
  // The answer to an earlier try may have been lost on the way.
  if (upload.code) return toItem(upload);
  await checkComplete(upload);
  return toItem(await finishStored(upload));
}
