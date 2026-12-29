import 'server-only';

import { and, eq, isNull, lt, sql } from 'drizzle-orm';
import { headers } from 'next/headers';

import { getDb } from '@/db/client';
import { files, type StoredFile } from '@/db/schema';
import type { LinkState } from '@/lib/contract';
import { addressOf, createLimit } from '@/lib/server/limits';
import { Refused } from '@/lib/server/refused';
import { sameText, unseal } from '@/lib/server/secret';

import { giveOpen, givePassword } from './grants';
import { findLink, goneState, openState, readState } from './state';

const WAIT_MINUTES = 15;

const tries = createLimit({ most: 5, minutes: WAIT_MINUTES });
// Someone with many addresses still can't try many passwords on one file.
const triesOnFile = createLimit({ most: 200, minutes: WAIT_MINUTES });

async function checkPassword(file: StoredFile, password: string) {
  const visitor = `${addressOf(await headers())} ${file.id}`;
  if (!tries.left(visitor) || !triesOnFile.left(file.id)) {
    throw new Refused('too_many_tries', `Too many tries. Come back in ${WAIT_MINUTES} minutes`);
  }
  if (sameText(password.trim(), unseal(file.sealedPassword!))) {
    tries.clear(visitor);
    return givePassword(file);
  }
  triesOnFile.count(file.id);
  const triesLeft = tries.count(visitor);
  if (!triesLeft) throw new Refused('too_many_tries', `Too many tries. Come back in ${WAIT_MINUTES} minutes`);
  const says = triesLeft === 1 ? '1 try left' : `${triesLeft} tries left`;
  throw new Refused('wrong_password', `Wrong password. ${says}`, { triesLeft });
}

async function countOpen(file: StoredFile): Promise<LinkState> {
  // One statement, so two people can't both get the last open.
  const [counted] = await getDb()
    .update(files)
    .set({
      opens: sql`${files.opens} + 1`,
      closedAt: sql`case when ${files.opens} + 1 >= ${files.openLimit} then now() end`
    })
    .where(and(eq(files.id, file.id), isNull(files.closedAt), lt(files.opens, files.openLimit)))
    .returning();
  if (!counted) {
    const [closed] = await getDb().select().from(files).where(eq(files.id, file.id));
    return goneState(closed ?? null);
  }
  const isLast = counted.closedAt !== null;
  await giveOpen(counted, { isLast });
  return openState(counted, isLast);
}

/** Someone pressed the button on the page. A bot that only reads the page never gets here, so it uses no open. */
export async function openLink(code: string, password?: string): Promise<LinkState> {
  const file = await findLink(code);
  if (file?.audience === 'password' && !file.closedAt && password !== undefined) {
    await checkPassword(file, password);
    return readState(file);
  }
  const state = await readState(file);
  return state.status === 'limited' ? countOpen(file!) : state;
}
