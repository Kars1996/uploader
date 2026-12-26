import 'server-only';

import { randomBytes } from 'node:crypto';

import type { KarsUser } from '@kars/id';
import { and, eq, gt, lte } from 'drizzle-orm';
import { cookies } from 'next/headers';

import { getDb } from '@/db/client';
import { people, sessions, type Person } from '@/db/schema';
import { env } from '@/lib/env';
import { hash } from '@/lib/server/secret';

const LASTS_S = 30 * 24 * 60 * 60;

/** Cookies for the app itself. The `__Host-` name stops other subdomains from setting them. */
export function cookieFor(name: string) {
  const secure = env.url.startsWith('https:');
  return {
    name: secure ? `__Host-${name}` : name,
    options: { httpOnly: true, secure, sameSite: 'lax', path: '/' } as const
  };
}

function sessionCookie() {
  return cookieFor('uploader-session');
}

/** Saves what KARS ID says about someone. */
export async function savePerson(user: KarsUser): Promise<Person> {
  const known = {
    name: user.name || user.username || 'Someone',
    username: user.username?.toLowerCase() ?? null,
    email: user.emailVerified ? (user.email?.toLowerCase() ?? null) : null,
    picture: user.picture ?? null,
    isAdmin: user.role === 'admin'
  };
  const [person] = await getDb()
    .insert(people)
    .values({ id: user.id, ...known })
    .onConflictDoUpdate({ target: people.id, set: known })
    .returning();
  return person!;
}

export async function startSession(personId: string, karsSessionId: string | null) {
  const token = randomBytes(32).toString('base64url');
  await getDb()
    .insert(sessions)
    .values({ tokenHash: hash(token), personId, karsSessionId, expiresAt: new Date(Date.now() + LASTS_S * 1000) });
  const { name, options } = sessionCookie();
  (await cookies()).set(name, token, { ...options, maxAge: LASTS_S });
}

export async function findPerson(): Promise<Person | null> {
  const token = (await cookies()).get(sessionCookie().name)?.value;
  if (!token) return null;
  const [row] = await getDb()
    .select({ person: people })
    .from(sessions)
    .innerJoin(people, eq(people.id, sessions.personId))
    .where(and(eq(sessions.tokenHash, hash(token)), gt(sessions.expiresAt, new Date())));
  return row?.person ?? null;
}

export async function endSession() {
  const jar = await cookies();
  const { name, options } = sessionCookie();
  const token = jar.get(name)?.value;
  if (token)
    await getDb()
      .delete(sessions)
      .where(eq(sessions.tokenHash, hash(token)));
  jar.set(name, '', { ...options, maxAge: 0 });
}

type Ended = { userId: string | null; sessionId: string | null; issuedAt: number };

/** Ends the sessions that KARS ID says are over. A later sign-in stays. */
export async function endKarsSessions({ userId, sessionId, issuedAt }: Ended) {
  const which = sessionId ? eq(sessions.karsSessionId, sessionId) : eq(sessions.personId, userId!);
  const before = new Date((issuedAt + 1) * 1000);
  await getDb()
    .delete(sessions)
    .where(and(which, lte(sessions.createdAt, before)));
}
