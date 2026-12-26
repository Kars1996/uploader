import 'server-only';

import { randomUUID } from 'node:crypto';

import { and, eq, isNull } from 'drizzle-orm';

import { PART_SIZE, TAG_SIZE } from '@/constants';
import { getDb } from '@/db/client';
import { files, guests, type StoredFile } from '@/db/schema';
import type { StartedUpload, StartUploadInput } from '@/lib/contract';
import { makePassword } from '@/lib/passwords';
import { getSettings } from '@/lib/people/settings';
import { notFound, Refused } from '@/lib/server/refused';
import { seal } from '@/lib/server/secret';
import { deleteFiles } from '@/lib/storage/cleanup';
import { createFile, removeFromDisk, sizeOnDisk, writePart } from '@/lib/storage/disk';
import { checkRoom } from '@/lib/storage/limits';
import { cleanPicture, readPicture } from '@/lib/storage/pictures';
import { cleanType } from '@/lib/storage/types';

import { checkFolder, endOf } from './change';
import { makeCode } from './codes';
import { findOwnFile, toItem } from './items';

const CODE_TRIES = 12;
const UNIQUE_VIOLATION = '23505';

export async function startUpload(personId: string, input: StartUploadInput): Promise<StartedUpload> {
  await checkFolder(personId, input.folderId);
  const replaced = input.replaces ? await findOwnFile(personId, input.replaces) : null;
  await checkRoom({ personId, size: input.size, freed: replaced?.size });
  const { replaces, ...upload } = input;
  const id = randomUUID();
  await createFile(id);
  await getDb()
    .insert(files)
    .values({
      ...upload,
      id,
      personId,
      type: cleanType(input.type),
      sealedPassword: input.audience === 'password' ? seal(makePassword()) : null,
      replacesId: replaces
    });
  return { id, partSize: PART_SIZE };
}

async function findUpload(personId: string, id: string) {
  const [upload] = await getDb()
    .select()
    .from(files)
    .where(and(eq(files.id, id), eq(files.personId, personId)));
  return upload ?? notFound();
}

export async function savePart(personId: string, id: string, part: number, body: ReadableStream<Uint8Array> | null) {
  const upload = await findUpload(personId, id);
  if (upload.code) throw new Refused('bad_request', 'That upload is already finished.');
  const partSize = PART_SIZE + (upload.encrypted ? TAG_SIZE : 0);
  const from = part * partSize;
  if (!body || from >= upload.size) throw new Refused('bad_request', 'That part is not in this file.');
  await writePart({ id, from, size: Math.min(partSize, upload.size - from), body });
}

export async function cancelUpload(personId: string, id: string) {
  await deleteFiles(and(eq(files.id, id), eq(files.personId, personId), isNull(files.code))!);
}

function isTaken(error: unknown) {
  const cause = error instanceof Error ? (error.cause ?? error) : null;
  return cause !== null && typeof cause === 'object' && 'code' in cause && cause.code === UNIQUE_VIOLATION;
}

/** What a file keeps when another one takes its place. */
function keptFrom(old: StoredFile) {
  const { folderId, audience, sealedPassword, lifetime, endsAt, openLimit, opens, embed, name, createdAt } = old;
  return { folderId, audience, sealedPassword, lifetime, endsAt, openLimit, opens, embed, name, createdAt };
}

/** Gives the file its link. Until then nobody can open it. */
async function publish(upload: StoredFile, change: Partial<StoredFile>) {
  const { domain, linkStyle } = await getSettings(upload.personId);
  for (let attempt = 0; attempt < CODE_TRIES; attempt += 1) {
    try {
      return await getDb().transaction(async (tx) => {
        const [old] = upload.replacesId
          ? await tx.select().from(files).where(eq(files.id, upload.replacesId)).for('update')
          : [];
        const kept = old ? keptFrom(old) : {};
        const code = makeCode(linkStyle, old?.name ?? upload.name, attempt);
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
      });
    } catch (error) {
      if (!isTaken(error)) throw error;
    }
  }
  throw new Error('No free code was found for a link.');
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

export async function finishUpload(personId: string, id: string) {
  const upload = await findUpload(personId, id);
  // The answer to an earlier try may have been lost on the way.
  if (upload.code) return toItem(upload);
  if ((await sizeOnDisk(id)) !== upload.size) throw new Refused('bad_request', 'The upload is not complete.');
  return toItem(await finishStored(upload));
}
