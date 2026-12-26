import 'server-only';

import { and, eq, isNotNull } from 'drizzle-orm';

import { getDb } from '@/db/client';
import { people } from '@/db/schema';
import { env } from '@/lib/env';
import { originOf } from '@/lib/people/settings';
import { Refused } from '@/lib/server/refused';

import { findLink } from './state';

const TIMEOUT_MS = 10_000;

/** Sends the admins an email with the link. */
export async function reportLink(code: string) {
  const file = await findLink(code);
  if (!env.mail || !file) throw new Refused('not_found', 'That was not found. It may have been deleted.');
  const admins = await getDb()
    .select({ email: people.email })
    .from(people)
    .where(and(eq(people.isAdmin, true), isNotNull(people.email)));
  const response = await fetch(env.mail.url, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.mail.key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      to: admins.map(({ email }) => email),
      subject: 'Someone reported a file',
      text: `${originOf(file.domain)}/${file.code}\n\n${file.name}`,
      idempotencyKey: `report-${file.id}`
    }),
    redirect: 'error',
    signal: AbortSignal.timeout(TIMEOUT_MS)
  }).catch(() => null);
  if (!response?.ok) throw new Refused('server_error', 'The report was not sent. Try again.');
}
