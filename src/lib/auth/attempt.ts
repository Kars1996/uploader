import 'server-only';

import type { KarsAttempt } from '@kars/id';
import { cookies } from 'next/headers';

import { env } from '@/lib/env';
import { readSigned, sign } from '@/lib/server/secret';

import { cookieFor } from './session';

type Attempt = KarsAttempt & { to: string };

const LASTS_S = 10 * 60;

/** Only a page of this app. Anything else goes to the first page. */
export function safePath(to: string | null) {
  if (!to?.startsWith('/')) return '/';
  const url = URL.canParse(to, env.url) ? new URL(to, env.url) : null;
  return url?.origin === env.url ? url.pathname + url.search : '/';
}

export async function keepAttempt(attempt: Attempt) {
  const { name, options } = cookieFor('uploader-sign-in');
  (await cookies()).set(name, sign('sign-in', attempt, LASTS_S), { ...options, maxAge: LASTS_S });
}

export async function takeAttempt() {
  const jar = await cookies();
  const { name, options } = cookieFor('uploader-sign-in');
  const attempt = readSigned<Attempt>('sign-in', jar.get(name)?.value);
  jar.set(name, '', { ...options, maxAge: 0 });
  return attempt;
}
