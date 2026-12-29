import 'server-only';

import { stat } from 'node:fs/promises';

import { and, eq, gt, inArray, isNull, lt, or, type SQL } from 'drizzle-orm';

import { getDb } from '@/db/client';
import { files, sessions } from '@/db/schema';
import { isId } from '@/lib/server/ids';

import { filePath, listDisk, removeFromDisk } from './disk';

/** How long the person who used the last open can still get the bytes. */
export const LAST_OPEN_MS = 15 * 60_000;

const UNFINISHED_MS = 24 * 60 * 60_000;
const BATCH = 500;

/** Deletes files with everything that belongs to them. The row goes first, so no link leads to missing bytes. */
export async function deleteFiles(which: SQL) {
  const gone = await getDb().delete(files).where(which).returning({ id: files.id });
  // A file that stays behind here is found again by `removeLeftovers`.
  await Promise.allSettled(gone.map(({ id }) => removeFromDisk(id)));
  return gone.length;
}

/** Deletes files that had their last open. The row of a secret stays, to tell its owner when that was. */
export async function deleteOpened(which: SQL) {
  await deleteFiles(and(which, eq(files.kind, 'file'))!);
  const secrets = await getDb()
    .select({ id: files.id })
    .from(files)
    .where(and(which, eq(files.kind, 'secret'), gt(files.size, 0)));
  for (const { id } of secrets) {
    await removeFromDisk(id);
    await getDb().update(files).set({ size: 0 }).where(eq(files.id, id));
  }
}

/** Deletes files past their time, files with no opens left and uploads that nobody finished. */
export async function removeEnded() {
  const now = Date.now();
  await deleteFiles(
    or(
      lt(files.endsAt, new Date(now)),
      and(isNull(files.code), isNull(files.sentAt), lt(files.createdAt, new Date(now - UNFINISHED_MS)))
    )!
  );
  await deleteOpened(lt(files.closedAt, new Date(now - LAST_OPEN_MS)));
  await getDb()
    .delete(sessions)
    .where(lt(sessions.expiresAt, new Date(now)));
}

/** Deletes bytes on the disk that no row knows, such as after a crash. */
export async function removeLeftovers() {
  const ids = (await listDisk()).filter(isId);
  for (let from = 0; from < ids.length; from += BATCH) {
    const some = ids.slice(from, from + BATCH);
    const rows = await getDb().select({ id: files.id }).from(files).where(inArray(files.id, some));
    const known = new Set(rows.map(({ id }) => id));
    for (const id of some.filter((name) => !known.has(name))) {
      const found = await stat(filePath(id)).catch(() => null);
      // A new upload makes its file just before its row.
      if (!found || Date.now() - found.mtimeMs > UNFINISHED_MS) await removeFromDisk(id);
    }
  }
}
