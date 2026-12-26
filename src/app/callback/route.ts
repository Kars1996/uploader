import { KarsIdError } from '@kars/id';
import { NextResponse } from 'next/server';

import { takeAttempt } from '@/lib/auth/attempt';
import { getKarsId } from '@/lib/auth/kars-id';
import { savePerson, startSession } from '@/lib/auth/session';
import { env } from '@/lib/env';

function backWith(error: 'denied' | 'expired' | 'offline') {
  return NextResponse.redirect(`${env.url}/?error=${error}`);
}

export async function GET(request: Request) {
  const attempt = await takeAttempt();
  if (!attempt) return backWith('expired');
  try {
    const { user, sessionId } = await getKarsId().finish(new URL(request.url).search, attempt);
    const person = await savePerson(user);
    await startSession(person.id, sessionId);
    return NextResponse.redirect(env.url + attempt.to);
  } catch (error) {
    if (error instanceof KarsIdError && (error.code === 'denied' || error.code === 'expired')) {
      return backWith(error.code);
    }
    console.error('A sign-in failed.', error);
    return backWith('offline');
  }
}
