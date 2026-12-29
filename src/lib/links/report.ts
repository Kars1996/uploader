import 'server-only';

import { and, eq, isNotNull } from 'drizzle-orm';
import { headers } from 'next/headers';

import { getDb } from '@/db/client';
import { people } from '@/db/schema';
import { env } from '@/lib/env';
import { addressOf, createLimit } from '@/lib/server/limits';
import { notFound, Refused } from '@/lib/server/refused';

const TIMEOUT_MS = 10_000;

const reports = createLimit({ most: 5, minutes: 60 });
const allReports = createLimit({ most: 50, minutes: 60 });

type Reported = { id: string; name: string; address: string };

/** Sends the admins an email with the link. */
export async function reportLink({ id, name, address }: Reported) {
  if (!env.mail) notFound();
  const visitor = addressOf(await headers());
  if (!reports.left(visitor) || !allReports.left('all')) {
    throw new Refused('too_many_tries', 'Too many reports. Try again in an hour.');
  }
  reports.count(visitor);
  allReports.count('all');

  const admins = await getDb()
    .select({ email: people.email })
    .from(people)
    .where(and(eq(people.isAdmin, true), isNotNull(people.email)));
  const response = await fetch(env.mail.url, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.mail.key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      to: admins.map(({ email }) => email),
      subject: 'Someone reported a link',
      text: `${address}\n\n${name}`,
      idempotencyKey: `report-${id}`
    }),
    redirect: 'error',
    signal: AbortSignal.timeout(TIMEOUT_MS)
  }).catch(() => null);
  if (!response?.ok) throw new Refused('server_error', 'The report was not sent. Try again.');
}
