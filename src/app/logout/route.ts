import { NextResponse } from 'next/server';

import { endSession } from '@/lib/auth/session';
import { env } from '@/lib/env';

export async function POST(request: Request) {
  if (request.headers.get('origin') === env.url) await endSession();
  return NextResponse.redirect(`${env.url}/`, 303);
}
