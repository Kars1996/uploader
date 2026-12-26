import { KarsIdError } from '@kars/id';

import { getKarsId } from '@/lib/auth/kars-id';
import { endKarsSessions } from '@/lib/auth/session';

/** KARS ID calls this when someone signs out there or loses access. */
export async function POST(request: Request) {
  const headers = { 'cache-control': 'no-store' };
  const form = await request.formData().catch(() => null);
  const token = form?.get('logout_token');
  if (typeof token !== 'string') return new Response(null, { status: 400, headers });
  try {
    await endKarsSessions(await getKarsId().readLogout(token));
    return new Response(null, { status: 200, headers });
  } catch (error) {
    if (error instanceof KarsIdError && error.code === 'bad_token') return new Response(null, { status: 400, headers });
    console.error('A sign-out from KARS ID failed.', error);
    return new Response(null, { status: 503, headers });
  }
}
