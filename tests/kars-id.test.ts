import assert from 'node:assert/strict';
import { generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';

import { eq, inArray } from 'drizzle-orm';

import { getDb } from '@/db/client';
import { people, uploaders } from '@/db/schema';
import { canUpload } from '@/lib/people/uploaders';

// Stands in for KARS ID at KARS_ID_ISSUER, so the started app has to use the same one.
const { APP_URL = '', KARS_ID_CLIENT_ID = '', KARS_ID_ISSUER = '' } = process.env;
const issuer = URL.canParse(KARS_ID_ISSUER) ? new URL(KARS_ID_ISSUER) : null;
const skip = APP_URL && issuer?.hostname === 'localhost' ? false : 'Set APP_URL and a KARS_ID_ISSUER on localhost';

const { publicKey, privateKey } = generateKeyPairSync('ed25519');
const run = randomUUID().slice(0, 8);
const moss = { id: `${run}-1`, name: 'Moss', username: `${run}-moss`, email: `${run}-moss@example.com` };
const wren = { id: `${run}-2`, name: 'Wren', username: `${run}-wren`, email: `${run}-wren@example.com` };

const karsId = createServer((request, response) => {
  const answer = request.url?.endsWith('/jwks')
    ? { keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'one', alg: 'EdDSA' }] }
    : { issuer: issuer!.origin, jwks_uri: `${issuer!.origin}/jwks` };
  response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(answer));
});

function makeToken({ typ = 'kars-admin+jwt', aud = KARS_ID_CLIENT_ID } = {}) {
  const now = Math.floor(Date.now() / 1000);
  const text = [
    { alg: 'EdDSA', kid: 'one', typ },
    { iss: issuer!.origin, aud, sub: '1', iat: now, exp: now + 60 }
  ]
    .map((part) => Buffer.from(JSON.stringify(part)).toString('base64url'))
    .join('.');
  return `${text}.${sign(null, Buffer.from(text), privateKey).toString('base64url')}`;
}

function call(path = '', body?: object, token = makeToken()) {
  return fetch(`${APP_URL}/api/kars-id/uploaders${path}`, {
    method: body ? 'PUT' : 'GET',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : null
  });
}

async function change(person: typeof moss, allowed: boolean) {
  const { status } = await call(`/${person.id}`, { ...person, canUpload: allowed });
  assert.equal(status, 204);
}

async function listMine() {
  const { uploaders: all } = (await (await call()).json()) as { uploaders: { personId: string; value: string }[] };
  return all.filter(({ value, personId }) => `${value} ${personId}`.includes(run));
}

before(async () => {
  if (skip) return;
  await new Promise<void>((done) => karsId.listen(Number(issuer!.port), done));
});

after(async () => {
  if (skip) return;
  karsId.close();
  await getDb()
    .delete(people)
    .where(inArray(people.id, [moss.id, wren.id]));
  await getDb().$client.end();
});

test('KARS ID lets someone upload before their first visit, and stops them', { skip }, async () => {
  await change(moss, true);
  await change(moss, true);
  assert.deepEqual(await listMine(), [{ personId: moss.id, value: moss.username }]);
  const [person] = await getDb().select().from(people).where(eq(people.id, moss.id));
  assert.equal((await canUpload(person!)).canUpload, true);

  await change(moss, false);
  assert.deepEqual(await listMine(), []);
  assert.equal((await canUpload(person!)).canUpload, false);
});

test('an invite by name or email becomes theirs', { skip }, async () => {
  await getDb().insert(uploaders).values({ value: moss.email });
  await change(moss, true);
  assert.deepEqual(await listMine(), [{ personId: moss.id, value: moss.email }]);

  await getDb().insert(uploaders).values({ value: wren.username });
  await change(wren, false);
  assert.equal((await listMine()).length, 1);
  await change(moss, false);
});

test('someone with an old name of somebody else can be added', { skip }, async () => {
  await change(moss, true);
  await change({ ...wren, username: moss.username }, true);
  assert.deepEqual(new Set((await listMine()).map(({ personId }) => personId)), new Set([moss.id, wren.id]));
});

test('only a request from KARS ID to this app gets in', { skip }, async () => {
  for (const token of ['nope', makeToken({ typ: 'logout+jwt' }), makeToken({ aud: 'another-app' })]) {
    assert.equal((await call('', undefined, token)).status, 401);
    assert.equal((await call(`/${moss.id}`, { ...moss, canUpload: true }, token)).status, 401);
  }
});
