import { receiveFile } from '@/lib/files/receive';
import { findUploaderByKey } from '@/lib/people/keys';
import { originOf } from '@/lib/people/settings';
import { addressOf, createLimit } from '@/lib/server/limits';
import { Refused } from '@/lib/server/refused';

const wrongKeys = createLimit({ most: 20, minutes: 10 });

async function receive(request: Request) {
  const visitor = addressOf(request.headers);
  if (!wrongKeys.left(visitor)) throw new Refused('too_many_tries', 'Too many wrong keys. Try again in 10 minutes.');
  const key = request.headers.get('key') ?? request.headers.get('authorization')?.replace(/^Bearer /i, '');
  const personId = key ? await findUploaderByKey(key.trim()) : null;
  if (!personId) {
    wrongKeys.count(visitor);
    throw new Refused('signed_out', 'That key is wrong. Copy it again from Settings.');
  }
  const { domain, code } = await receiveFile(personId, request);
  return `${originOf(domain)}/${code}`;
}

/** For ShareX, curl and other apps. It answers with only text, so any app can use it. */
export async function POST(request: Request) {
  try {
    return new Response(await receive(request), { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    if (error instanceof Refused) return new Response(error.message, { status: error.status });
    console.error(error);
    return new Response('Something went wrong. Try again.', { status: 500 });
  }
}
