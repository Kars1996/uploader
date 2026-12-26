import 'server-only';

import { randomUUID } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

import busboy from 'busboy';

import { NAME_MAX } from '@/constants';
import { getDb } from '@/db/client';
import { files, type StoredFile } from '@/db/schema';
import { cleanName } from '@/lib/contract';
import { Refused } from '@/lib/server/refused';
import { filePath, removeFromDisk, sizeOnDisk } from '@/lib/storage/disk';
import { checkRoom } from '@/lib/storage/limits';
import { cleanType } from '@/lib/storage/types';

import { finishStored } from './uploads';

type Received = { id: string; name: string; type: string };

function openForm(request: Request, most: number) {
  try {
    return busboy({
      headers: { 'content-type': request.headers.get('content-type') ?? '' },
      defParamCharset: 'utf8',
      limits: { files: 1, fields: 0, fileSize: most }
    });
  } catch {
    throw new Refused('bad_request', 'Send the file as a form, in a field called file.');
  }
}

/** Writes the first file of a form straight to the disk. */
async function storeForm(request: Request, most: number): Promise<Received> {
  const form = openForm(request, most);
  const id = randomUUID();
  let saving: Promise<Received> | undefined;

  form.on('file', (_field, stream, { filename, mimeType }) => {
    saving = pipeline(stream, createWriteStream(filePath(id), { flags: 'wx' })).then(() => {
      if (stream.truncated) throw new Refused('too_big', 'That file is too big.');
      return { id, name: cleanName(filename ?? '').slice(-NAME_MAX) || 'file', type: cleanType(mimeType) };
    });
    // It is awaited below. This stops a warning when the form itself fails first.
    saving.catch(() => {});
  });

  try {
    await pipeline(Readable.fromWeb(request.body as Parameters<typeof Readable.fromWeb>[0]), form);
    if (!saving) throw new Refused('bad_request', 'Send the file as a form, in a field called file.');
    return await saving;
  } catch (error) {
    await saving?.catch(() => {});
    await removeFromDisk(id);
    throw error instanceof Refused ? error : new Refused('bad_request', 'The upload did not arrive in full.');
  }
}

/** Takes a file from ShareX, curl or another app. */
export async function receiveFile(personId: string, request: Request): Promise<StoredFile> {
  if (!request.body) throw new Refused('bad_request', 'Send the file as a form, in a field called file.');
  const announced = Number(request.headers.get('content-length') ?? 0);
  const most = await checkRoom({ personId, size: announced });
  const received = await storeForm(request, most);
  try {
    const [upload] = await getDb()
      .insert(files)
      .values({ ...received, personId, size: await sizeOnDisk(received.id) })
      .returning();
    return await finishStored(upload!);
  } catch (error) {
    await removeFromDisk(received.id);
    throw error;
  }
}
