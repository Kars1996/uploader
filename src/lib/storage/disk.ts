import 'server-only';

import { createReadStream } from 'node:fs';
import { mkdir, open, readdir, rm, stat, statfs } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';

import { env } from '@/lib/env';
import { Refused } from '@/lib/server/refused';

const KEPT_FREE_BYTES = 512 * 1024 * 1024;

export const folders = {
  get files() {
    return path.join(env.dataDir, 'files');
  },
  get thumbs() {
    return path.join(env.dataDir, 'thumbs');
  }
};

export function filePath(id: string) {
  return path.join(folders.files, id);
}

export function thumbPath(id: string) {
  return path.join(folders.thumbs, id);
}

export async function prepareStorage() {
  await Promise.all([mkdir(folders.files, { recursive: true }), mkdir(folders.thumbs, { recursive: true })]);
}

/** Keeps the last part of the disk free, because the database needs it too. */
export async function hasDiskSpace(size: number) {
  const { bavail, bsize } = await statfs(env.dataDir);
  return bavail * bsize - size >= KEPT_FREE_BYTES;
}

export async function createFile(id: string) {
  await (await open(filePath(id), 'wx')).close();
}

export async function sizeOnDisk(id: string) {
  return (await stat(filePath(id))).size;
}

type Part = { id: string; from: number; size: number; body: ReadableStream<Uint8Array> };

/** Writes one part in its place. Sending a part again is safe, and a part can't leave a gap before it. */
export async function writePart({ id, from, size, body }: Part) {
  if (from > (await sizeOnDisk(id))) throw new Refused('bad_request', 'A part is missing. Start the upload again.');
  const file = await open(filePath(id), 'r+');
  let written = 0;
  try {
    for await (const chunk of body) {
      if (written + chunk.length > size) throw new Refused('bad_request', 'That part is too long.');
      await file.write(chunk, 0, chunk.length, from + written);
      written += chunk.length;
    }
  } finally {
    await file.close();
  }
  if (written !== size) throw new Refused('bad_request', 'That part did not arrive in full.');
}

export function readRange(place: string, start: number, end: number) {
  return Readable.toWeb(createReadStream(place, { start, end })) as ReadableStream<Uint8Array>;
}

export async function removeFromDisk(id: string) {
  await Promise.all([rm(filePath(id), { force: true }), rm(thumbPath(id), { force: true })]);
}

export async function listDisk() {
  const names = await Promise.all([readdir(folders.files), readdir(folders.thumbs)]);
  return [...new Set(names.flat())];
}
