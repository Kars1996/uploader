import { NextResponse } from 'next/server';

import { keepAttempt, safePath } from '@/lib/auth/attempt';
import { getKarsId } from '@/lib/auth/kars-id';
import { env } from '@/lib/env';

export async function GET(request: Request) {
  const { host, pathname, search, searchParams } = new URL(request.url);
  // The cookie of the sign-in has to be on the host that KARS ID sends people back to.
  const asked = request.headers.get('host') ?? host;
  if (asked !== new URL(env.url).host) return NextResponse.redirect(env.url + pathname + search);

  try {
    const { url, attempt } = await getKarsId().start();
    await keepAttempt({ ...attempt, to: safePath(searchParams.get('to')) });
    const address = new URL(url);
    if (searchParams.has('other')) address.searchParams.set('prompt', 'login');
    return NextResponse.redirect(address);
  } catch (error) {
    console.error('KARS ID did not start a sign-in.', error);
    return NextResponse.redirect(`${env.url}/?error=offline`);
  }
}
