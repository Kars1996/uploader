import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';

import { eq, inArray } from 'drizzle-orm';
import sharp from 'sharp';

import { PART_SIZE } from '@/constants';
import { getDb } from '@/db/client';
import { files, people, requests, sessions, uploaders } from '@/db/schema';
import type {
  FileItem,
  FilePage,
  Limits,
  LinkState,
  RequestItem,
  SettingsAnswer,
  StaffFilePage,
  StartedUpload,
  Uploader
} from '@/lib/contract';
import { hash } from '@/lib/server/secret';

// Runs against a started app that uses the same database, UPLOADER_URL and UPLOADER_SECRET.
const { APP_URL = '' } = process.env;
const skip = APP_URL ? false : 'Set APP_URL to test a running app';

const names = { owner: 'owner', friend: 'friend', guest: 'guest', stranger: 'stranger' };
type Who = keyof typeof names;
const run = randomUUID().slice(0, 8);
const idOf = (who: Who) => `${run}-${who}`;

type Call = { as?: Who; cookie?: string; body?: object; headers?: Record<string, string>; origin?: string | null };

async function call(method: string, path: string, options: Call = {}) {
  const { as, cookie, body, headers = {}, origin = APP_URL } = options;
  const jar = [as && `uploader-session=${idOf(as)}`, cookie].filter(Boolean).join('; ');
  const isRaw = body instanceof Uint8Array || body instanceof FormData;
  return fetch(APP_URL + path, {
    method,
    redirect: 'manual',
    headers: {
      // Each run counts as another visitor, so the limits of the last one don't matter.
      'x-forwarded-for': run,
      ...(jar ? { cookie: jar } : {}),
      ...(origin ? { origin } : {}),
      ...(body && !isRaw ? { 'content-type': 'application/json' } : {}),
      ...headers
    },
    body: isRaw ? (body as BodyInit) : body ? JSON.stringify(body) : null
  });
}

async function read<Answer>(method: string, path: string, options?: Call): Promise<Answer> {
  const response = await call(method, path, options);
  const text = await response.text();
  assert.ok(response.ok, `${method} ${path} answered ${response.status}: ${text}`);
  return text ? JSON.parse(text) : (undefined as Answer);
}

async function refused(status: number, method: string, path: string, options?: Call) {
  const response = await call(method, path, options);
  assert.equal(response.status, status, `${method} ${path}`);
  return response.json();
}

const plain = {
  kind: 'file',
  type: 'text/plain',
  folderId: null,
  audience: 'anyone',
  lifetime: 'never',
  openLimit: null,
  encrypted: false,
  width: null,
  height: null
};

async function upload(bytes: Uint8Array, change: object = {}, as: Who = 'owner') {
  const body = { ...plain, name: 'note.txt', size: bytes.length, ...change };
  const { id, partSize } = await read<StartedUpload>('POST', '/api/uploads', { as, body });
  for (let part = 0; part * partSize < bytes.length; part += 1) {
    const piece = bytes.subarray(part * partSize, (part + 1) * partSize);
    await read('PUT', `/api/uploads/${id}/${part}`, { as, body: piece });
  }
  return read<FileItem>('POST', `/api/uploads/${id}/finish`, { as });
}

// 3230/100, the seconds of a latitude.
const SECONDS = Buffer.from([0x9e, 0x0c, 0, 0, 0x64, 0, 0, 0]);

const text = (value: string) => new TextEncoder().encode(value);
const codeOf = (file: FileItem) => file.link.split('/').at(-1)!;
const cookiesOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((line) => line.split(';')[0])
    .join('; ');

async function open(file: FileItem, options: Call & { password?: string } = {}) {
  const { password, ...rest } = options;
  const response = await call('POST', `/api/open/${codeOf(file)}`, { ...rest, body: { password } });
  return { status: response.status, body: (await response.json()) as LinkState, cookie: cookiesOf(response) };
}

before(async () => {
  if (skip) return;
  const db = getDb();
  const all = Object.keys(names) as Who[];
  await db.insert(people).values(
    all.map((who) => ({
      id: idOf(who),
      name: names[who],
      username: idOf(who),
      email: `${idOf(who)}@example.com`,
      isAdmin: who === 'owner'
    }))
  );
  await db.insert(sessions).values(
    all.map((who) => ({
      tokenHash: hash(idOf(who)),
      personId: idOf(who),
      expiresAt: new Date(Date.now() + 600_000)
    }))
  );
});

after(async () => {
  if (skip) return;
  const mine = (Object.keys(names) as Who[]).map(idOf);
  for (const { id } of await getDb().select().from(files).where(inArray(files.personId, mine))) {
    await call('DELETE', `/api/files/${id}`, { as: 'owner' });
  }
  await getDb()
    .delete(uploaders)
    .where(eq(uploaders.value, idOf('friend')));
  await getDb().delete(people).where(inArray(people.id, mine));
  await getDb().$client.end();
});

test('only invited people can upload, until they are removed', { skip }, async () => {
  const body = { ...plain, name: 'a.txt', size: 1 };
  await refused(401, 'POST', '/api/uploads', { body });
  await refused(401, 'POST', '/api/uploads', { as: 'friend', body });
  await refused(403, 'POST', '/api/uploads', { as: 'owner', body, origin: 'https://evil.example' });
  await refused(403, 'POST', '/api/uploads', { as: 'owner', body, origin: null });

  const list = await read<Uploader[]>('POST', '/api/admin/uploaders', {
    as: 'owner',
    body: { value: `@${idOf('friend')}` }
  });
  const invited = list.find((one) => one.value === idOf('friend'))!;
  await upload(text('from a friend'), {}, 'friend');
  await refused(403, 'GET', '/api/admin/uploaders', { as: 'friend' });
  await refused(409, 'POST', '/api/admin/uploaders', { as: 'owner', body: { value: idOf('owner') } });

  // They are known by id now, so a new username changes nothing.
  await getDb()
    .update(people)
    .set({ username: `${run}-renamed` })
    .where(eq(people.id, idOf('friend')));
  await read('GET', '/api/files', { as: 'friend' });
  await getDb()
    .update(people)
    .set({ username: idOf('friend') })
    .where(eq(people.id, idOf('stranger')));
  await refused(401, 'GET', '/api/files', { as: 'stranger' });

  await read('DELETE', `/api/admin/uploaders/${invited.id}`, { as: 'owner' });
  await refused(401, 'GET', '/api/files', { as: 'friend' });
});

test('a file in several parts comes back the same', { skip }, async () => {
  const bytes = new Uint8Array(randomBytes(PART_SIZE * 2 + 77));
  const file = await upload(bytes, { name: 'big.bin', type: '' });
  const whole = await call('GET', `/raw/${codeOf(file)}`);
  assert.equal(Buffer.compare(Buffer.from(await whole.arrayBuffer()), bytes), 0);
  assert.match(whole.headers.get('content-disposition')!, /^attachment/);

  const range = await call('GET', `/raw/${codeOf(file)}`, {
    headers: { range: `bytes=${PART_SIZE - 3}-${PART_SIZE + 3}` }
  });
  assert.equal(range.status, 206);
  assert.deepEqual(new Uint8Array(await range.arrayBuffer()), bytes.slice(PART_SIZE - 3, PART_SIZE + 4));
  assert.equal((await call('GET', `/raw/${codeOf(file)}`, { headers: { range: 'bytes=999999999-' } })).status, 416);
  const same = await call('GET', `/raw/${codeOf(file)}`, { headers: { 'if-none-match': whole.headers.get('etag')! } });
  assert.equal(same.status, 304);
});

test('parts that are missing, too long or too short are refused', { skip }, async () => {
  const body = { ...plain, name: 'a.bin', size: PART_SIZE + 10 };
  const { id } = await read<StartedUpload>('POST', '/api/uploads', { as: 'owner', body });
  await refused(400, 'PUT', `/api/uploads/${id}/1`, { as: 'owner', body: new Uint8Array(10) });
  await refused(400, 'PUT', `/api/uploads/${id}/0`, { as: 'owner', body: new Uint8Array(10) });
  await read('PUT', `/api/uploads/${id}/0`, { as: 'owner', body: new Uint8Array(PART_SIZE) });
  await refused(400, 'PUT', `/api/uploads/${id}/1`, { as: 'owner', body: new Uint8Array(11) });
  await refused(400, 'PUT', `/api/uploads/${id}/2`, { as: 'owner', body: new Uint8Array(1) });
  await refused(400, 'POST', `/api/uploads/${id}/finish`, { as: 'owner' });
  await refused(401, 'PUT', `/api/uploads/${id}/0`, { as: 'stranger', body: new Uint8Array(1) });
  await read('DELETE', `/api/uploads/${id}`, { as: 'owner' });
  await refused(404, 'POST', `/api/uploads/${id}/finish`, { as: 'owner' });
  await refused(413, 'POST', '/api/uploads', { as: 'owner', body: { ...body, size: 1e13 } });
});

test('nobody can touch the files of someone else', { skip }, async () => {
  const file = await upload(text('mine'));
  await read('POST', '/api/admin/uploaders', { as: 'owner', body: { value: idOf('guest') } });
  for (const [method, path, body] of [
    ['PATCH', '', { name: 'taken' }],
    ['GET', '/raw', undefined],
    ['POST', '/guests', { value: 'someone' }]
  ] as const) {
    await refused(404, method, `/api/files/${file.id}${path}`, { as: 'guest', body });
  }
  await read('DELETE', `/api/files/${file.id}`, { as: 'guest' });
  assert.equal((await read<FilePage>('GET', '/api/files', { as: 'guest' })).files.length, 0);
  assert.equal((await call('GET', `/raw/${codeOf(file)}`)).status, 200);
  const list = await read<Uploader[]>('GET', '/api/admin/uploaders', { as: 'owner' });
  await read('DELETE', `/api/admin/uploaders/${list.find((one) => one.value === idOf('guest'))!.id}`, { as: 'owner' });
});

test('pages and scripts are never shown as a page', { skip }, async () => {
  const html = await upload(text('<script>alert(1)</script>'), { name: 'a.html', type: 'text/html' });
  const response = await call('GET', `/raw/${codeOf(html)}`);
  assert.equal(response.headers.get('content-type'), 'text/plain; charset=utf-8');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.match(response.headers.get('content-security-policy')!, /^sandbox/);
});

test('a password is needed, and wrong ones run out', { skip }, async () => {
  const file = await upload(text('secret'), { audience: 'password' });
  assert.match(file.password!, /^[a-z]+-[a-z]+-[a-z]+-\d\d$/);
  await refused(403, 'GET', `/raw/${codeOf(file)}`);
  const visitor = { headers: { 'x-forwarded-for': `${run}-guesser` } };
  for (const left of [4, 3, 2, 1]) {
    const { status, body } = await open(file, { ...visitor, password: 'nope' });
    assert.deepEqual([status, (body as unknown as { triesLeft: number }).triesLeft], [403, left]);
  }
  assert.equal((await open(file, { ...visitor, password: 'nope' })).status, 429);
  assert.equal((await open(file, { ...visitor, password: file.password! })).status, 429);

  const { body, cookie } = await open(file, { password: file.password! });
  assert.equal(body.status, 'open');
  assert.equal(await (await call('GET', `/raw/${codeOf(file)}`, { cookie })).text(), 'secret');

  await read('PATCH', `/api/files/${file.id}`, { as: 'owner', body: { password: 'another one' } });
  assert.equal((await call('GET', `/raw/${codeOf(file)}`, { cookie })).status, 403);
});

test('only the people on the list get in', { skip }, async () => {
  const file = await upload(text('for a guest'), { audience: 'invited' });
  await read('POST', `/api/files/${file.id}/guests`, { as: 'owner', body: { value: `${idOf('guest')}@EXAMPLE.com` } });
  assert.equal((await open(file)).body.status, 'signed_out');
  assert.equal((await open(file, { as: 'stranger' })).body.status, 'not_invited');
  await refused(403, 'GET', `/raw/${codeOf(file)}`, { as: 'stranger' });
  assert.equal((await open(file, { as: 'guest' })).body.status, 'open');
  assert.equal(await (await call('GET', `/raw/${codeOf(file)}`, { as: 'guest' })).text(), 'for a guest');

  const { guests } = await read<FileItem>('DELETE', `/api/files/${file.id}/guests/${idOf('guest')}@example.com`, {
    as: 'owner'
  });
  assert.equal(guests.length, 0);
  assert.equal((await open(file, { as: 'guest' })).body.status, 'not_invited');
});

test('a file for one open goes to one person and is then deleted', { skip }, async () => {
  const file = await upload(text('once'));
  await read('PATCH', `/api/files/${file.id}`, { as: 'owner', body: { openLimit: 1 } });
  await refused(403, 'GET', `/raw/${codeOf(file)}`);
  assert.equal((await open(file, { as: 'owner' })).body.status, 'open');

  const everyone = await Promise.all(Array.from({ length: 8 }, () => open(file)));
  const winners = everyone.filter(({ body }) => body.status === 'open');
  assert.equal(winners.length, 1);
  assert.equal((await call('GET', `/raw/${codeOf(file)}`)).status, 404);
  assert.equal(
    (await read<FilePage>('GET', '/api/files', { as: 'owner' })).files.some(({ id }) => id === file.id),
    false
  );

  const { cookie } = winners[0]!;
  const partly = await call('GET', `/raw/${codeOf(file)}`, { cookie, headers: { range: 'bytes=0-1' } });
  assert.equal(await partly.text(), 'on');
  const all = await call('GET', `/raw/${codeOf(file)}`, { cookie });
  assert.equal(all.headers.get('cache-control'), 'private, no-store');
  assert.equal(await all.text(), 'once');
  await new Promise((done) => setTimeout(done, 300));
  assert.equal((await call('GET', `/raw/${codeOf(file)}`, { cookie })).status, 404);
  assert.equal((await getDb().select().from(files).where(eq(files.id, file.id))).length, 0);
});

test('a secret says when it was opened, and its text is gone', { skip }, async () => {
  const secret = { kind: 'secret', name: 'Login', openLimit: 1 };
  await refused(400, 'POST', '/api/uploads', { as: 'owner', body: { ...plain, ...secret, size: 1 } });
  const tooLong = { ...plain, ...secret, encrypted: true, size: 1_000_000 };
  await refused(413, 'POST', '/api/uploads', { as: 'owner', body: tooLong });

  const file = await upload(text('locked'), { ...secret, encrypted: true });
  const { cookie } = await open(file);
  assert.equal(await (await call('GET', `/raw/${codeOf(file)}`, { cookie })).text(), 'locked');
  await new Promise((done) => setTimeout(done, 300));
  assert.equal((await call('GET', `/raw/${codeOf(file)}`, { cookie })).status, 404);

  const { files: listed } = await read<FilePage>('GET', '/api/files', { as: 'owner' });
  const { closedAt, size } = listed.find(({ id }) => id === file.id)!;
  assert.ok(closedAt);
  assert.equal(size, 0);
  assert.deepEqual((await open(file, { cookie })).body, { status: 'gone', openedAt: closedAt });
  await refused(404, 'PATCH', `/api/files/${file.id}`, { as: 'owner', body: { openLimit: null } });
  await read('DELETE', `/api/files/${file.id}`, { as: 'owner' });
  assert.deepEqual((await open(file)).body, { status: 'gone', openedAt: null });
});

test('someone with the link of a request can send, and only its owner can read', { skip }, async () => {
  const wants = [
    { name: 'Logo', kind: 'file' },
    { name: 'Login', kind: 'secret' }
  ];
  const body = { name: 'Website', lifetime: 'week', wants };
  await refused(401, 'POST', '/api/requests', { body });
  const request = await read<RequestItem>('POST', '/api/requests', { as: 'owner', body });
  const ask = `/api/ask/${request.link.split('/').at(-1)}`;
  const [logo, login] = request.wants;

  function begin(size: number, wantId = logo!.id) {
    const input = { name: 'logo.svg', type: 'image/svg+xml', size, wantId, salt: 'A'.repeat(22) };
    return call('POST', `${ask}/uploads`, { body: input });
  }
  async function send(sent: string) {
    const { id } = (await (await begin(sent.length)).json()) as StartedUpload;
    await read('PUT', `${ask}/uploads/${id}/0`, { body: text(sent) });
    await read('POST', `${ask}/uploads/${id}/finish`);
    await refused(400, 'PUT', `${ask}/uploads/${id}/0`, { body: text(sent) });
    await refused(404, 'PUT', `/api/uploads/${id}/0`, { as: 'owner', body: text(sent) });
  }
  async function received() {
    const all = await read<RequestItem[]>('GET', '/api/requests', { as: 'owner' });
    return all.find(({ id }) => id === request.id)!.wants;
  }

  assert.equal((await begin(1, randomUUID())).status, 404);
  assert.equal((await begin(1_000_000, login!.id)).status, 413);
  await send('first');
  await send('second');
  assert.deepEqual(
    (await received()).map(({ file }) => file?.size),
    ['second'.length, undefined]
  );
  const sentAt = `/api/requests/sent/${logo!.id}`;
  assert.equal(await (await call('GET', sentAt, { as: 'owner' })).text(), 'second');
  await refused(401, 'GET', sentAt);
  await Promise.all(Array.from({ length: 6 }, () => begin(100)));
  // The one that was sent, and the last one that started.
  assert.equal((await getDb().select().from(files).where(eq(files.wantId, logo!.id))).length, 2);

  const isOwner = eq(people.id, idOf('owner'));
  await getDb().update(people).set({ isAdmin: false }).where(isOwner);
  assert.equal((await begin(1)).status, 404);
  await getDb().update(people).set({ isAdmin: true }).where(isOwner);

  await getDb()
    .update(requests)
    .set({ endsAt: new Date(Date.now() - 1) })
    .where(eq(requests.id, request.id));
  assert.equal((await begin(1)).status, 404);
  assert.equal((await received()).length, 2);

  await read('DELETE', `/api/requests/${request.id}`, { as: 'owner' });
  await refused(404, 'GET', sentAt, { as: 'owner' });
});

test('a file past its time is gone', { skip }, async () => {
  const file = await upload(text('soon'), { lifetime: 'hour' });
  const left = new Date(file.endsAt!).getTime() - Date.now();
  assert.ok(left > 59 * 60_000 && left <= 60 * 60_000);
  await getDb()
    .update(files)
    .set({ endsAt: new Date(Date.now() - 1) })
    .where(eq(files.id, file.id));
  assert.equal((await open(file)).body.status, 'gone');
  assert.equal((await call('GET', `/raw/${codeOf(file)}`)).status, 404);
  await refused(404, 'PATCH', `/api/files/${file.id}`, { as: 'owner', body: { lifetime: 'never' } });
});

test('a photo loses its place and gets a small picture', { skip }, async () => {
  const photo = await sharp({ create: { width: 900, height: 600, channels: 3, background: '#246' } })
    .withMetadata({ orientation: 6 })
    .withExifMerge({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '51/1 30/1 3230/100' } })
    .jpeg()
    .toBuffer();
  const file = await upload(new Uint8Array(photo), { name: 'Été à Nice.JPG', type: 'image/jpeg' });
  assert.deepEqual([file.width, file.height], [600, 900]);
  assert.ok(photo.includes(SECONDS));
  const sent = Buffer.from(await (await call('GET', `/raw/${codeOf(file)}`)).arrayBuffer());
  assert.equal(sent.length, photo.length);
  assert.ok(!sent.includes(SECONDS));
  const thumb = await call('GET', file.thumb!, { as: 'owner' });
  assert.equal(thumb.headers.get('content-type'), 'image/webp');
  assert.equal((await sharp(await thumb.arrayBuffer()).metadata()).height, 720);
  await refused(401, 'GET', file.thumb!);
});

test('an upload can take the place of a file and keeps its settings', { skip }, async () => {
  const old = await upload(text('old'), { audience: 'password', lifetime: 'week' });
  await read('POST', `/api/files/${old.id}/guests`, { as: 'owner', body: { value: 'someone' } });
  const next = await upload(text('new'.padEnd(40)), { encrypted: true, replaces: old.id });
  assert.notEqual(next.link, old.link);
  assert.deepEqual(
    [next.password, next.endsAt, next.createdAt, next.name, next.encrypted, next.guests.map(({ value }) => value)],
    [old.password, old.endsAt, old.createdAt, old.name, true, ['someone']]
  );
  assert.equal((await open(old)).body.status, 'gone');
  await refused(404, 'POST', '/api/uploads', {
    as: 'owner',
    body: { ...plain, name: 'a', size: 1, replaces: randomUUID() }
  });
});

test('other apps upload with the key, until it is replaced', { skip }, async () => {
  const { key } = await read<SettingsAnswer>('GET', '/api/settings', { as: 'owner' });
  const visitor = { 'x-forwarded-for': `${run}-app` };
  function form(name = 'from curl.txt') {
    const body = new FormData();
    body.append('file', new Blob(['hello'], { type: 'text/plain' }), name);
    return body;
  }
  const sent = await call('POST', '/up', { origin: null, headers: { key, ...visitor }, body: form() });
  const link = await sent.text();
  assert.equal(sent.status, 200, link);
  assert.ok(link.startsWith(`${APP_URL}/`));
  assert.equal(await (await call('GET', `/raw/${link.split('/').at(-1)}`)).text(), 'hello');

  assert.equal((await call('POST', '/up', { headers: { key, ...visitor }, body: new FormData() })).status, 400);
  assert.equal((await call('POST', '/up', { headers: { key: 'up_wrong', ...visitor }, body: form() })).status, 401);
  const next = await read<SettingsAnswer>('POST', '/api/settings/key', { as: 'owner' });
  assert.notEqual(next.key, key);
  assert.equal((await call('POST', '/up', { headers: { key, ...visitor }, body: form() })).status, 401);
});

test('links can use the name of the file', { skip }, async () => {
  await read('PATCH', '/api/settings', { as: 'owner', body: { linkStyle: 'name' } });
  const name = `Été ${run} (1).JPG`;
  const [one, two] = [await upload(text('1'), { name }), await upload(text('2'), { name })];
  assert.equal(codeOf(one), `ete-${run}-1.jpg`);
  assert.match(codeOf(two), new RegExp(`^ete-${run}-1-[a-z0-9]{4}\\.jpg$`));
  assert.notEqual(codeOf(await upload(text('3'), { name: 'settings' })), 'settings');
  await refused(400, 'PATCH', '/api/settings', { as: 'owner', body: { domain: 'evil.example' } });
  await read('PATCH', '/api/settings', { as: 'owner', body: { linkStyle: 'short' } });
});

test('chats show only what a link may say', { skip }, async () => {
  const picture = await sharp({ create: { width: 40, height: 30, channels: 3, background: 'red' } })
    .png()
    .toBuffer();
  const embed = {
    style: 'card',
    site: 'My files',
    author: 'Wren',
    title: '{name} "&<b>',
    text: '{type} in {folder}',
    picture: 'large',
    colour: '#ff0055'
  };
  await read('PUT', '/api/embeds', { as: 'owner', body: { folderId: null, embed } });
  const shown = { type: 'image/png', name: 'secret-plan.png' };
  const discord = { headers: { 'user-agent': 'Mozilla/5.0 (compatible; Discordbot/2.0)' } };
  const pageOf = async (file: FileItem) => (await call('GET', `/${codeOf(file)}`, discord)).text();

  const file = await upload(picture, shown);
  const page = await pageOf(file);
  assert.match(page, /property="og:title" content="secret-plan\.png &quot;&amp;&lt;b&gt;"/);
  assert.match(page, /property="og:description" content="PNG in"/);
  assert.ok(page.includes(`property="og:image" content="${APP_URL}/raw/${codeOf(file)}"`));
  assert.match(page, /name="theme-color" content="#ff0055"/);
  const { author_name: author } = await read<{ author_name: string }>('GET', `/api/oembed/${codeOf(file)}`);
  assert.equal(author, 'Wren');

  for (const change of [{ audience: 'password' }, { audience: 'invited' }, { encrypted: true }]) {
    const quiet = await upload(change.encrypted ? randomBytes(picture.length + 16) : picture, { ...shown, ...change });
    assert.doesNotMatch(await pageOf(quiet), /<(meta|title)[^>]*>?[^<]*secret-plan/, JSON.stringify(change));
    await refused(404, 'GET', `/api/oembed/${codeOf(quiet)}`);
  }

  await read('PUT', '/api/embeds', { as: 'owner', body: { folderId: null, embed: { ...embed, style: 'file' } } });
  const sent = await call('GET', `/${codeOf(file)}`, discord);
  assert.equal(sent.headers.get('location'), `/raw/${codeOf(file)}`);
});

test('files are found by folder and by word, page by page', { skip }, async () => {
  const folder = await read<{ id: string }>('POST', '/api/folders', { as: 'owner', body: { name: `Folder ${run}` } });
  await refused(409, 'POST', '/api/folders', { as: 'owner', body: { name: `folder ${run}` } });
  const file = await upload(text('x'), { name: '100%_done.txt', folderId: folder.id });
  const inFolder = await read<FilePage>('GET', `/api/files?folder=${folder.id}`, { as: 'owner' });
  assert.deepEqual(
    inFolder.files.map(({ id }) => id),
    [file.id]
  );
  const found = await read<FilePage>('GET', `/api/files?word=${encodeURIComponent('100%_')}`, { as: 'owner' });
  assert.deepEqual(
    found.files.map(({ id }) => id),
    [file.id]
  );

  const code = () => randomUUID();
  const createdAt = new Date(0);
  const rows = Array.from({ length: 130 }, () => ({
    personId: idOf('owner'),
    code: code(),
    name: `${run}-many`,
    type: 'text/plain',
    size: 0,
    createdAt
  }));
  await getDb().insert(files).values(rows);
  const seen = new Set<string>();
  let next: string | null = '';
  while (next !== null) {
    const page: FilePage = await read(
      'GET',
      `/api/files?word=${run}-many${next && `&after=${encodeURIComponent(next)}`}`,
      { as: 'owner' }
    );
    for (const { id } of page.files) seen.add(id);
    next = page.next;
  }
  assert.equal(seen.size, 130);
  await getDb()
    .delete(files)
    .where(eq(files.name, `${run}-many`));

  await read('DELETE', `/api/folders/${folder.id}`, { as: 'owner' });
  const kept = await read<FilePage>('GET', '/api/files?word=100%25', { as: 'owner' });
  assert.equal(kept.files[0]!.folderId, null);
});

test('admins set how much people can keep', { skip }, async () => {
  const [friend] = (
    await read<Uploader[]>('POST', '/api/admin/uploaders', { as: 'owner', body: { value: idOf('stranger') } })
  ).filter((one) => one.name === null);
  await getDb()
    .update(people)
    .set({ username: idOf('stranger') })
    .where(eq(people.id, idOf('stranger')));
  const mb = 1024 * 1024;
  await upload(text('a file'), {}, 'stranger');
  await read('PATCH', `/api/admin/uploaders/${friend!.id}`, { as: 'owner', body: { storageMb: 1024 } });
  const body = { ...plain, name: 'a.bin', size: 1024 * mb };
  assert.equal((await refused(507, 'POST', '/api/uploads', { as: 'stranger', body })).error, 'full');
  await refused(413, 'POST', '/api/uploads', { as: 'stranger', body: { ...body, size: 20_000 * mb } });
  await refused(403, 'PATCH', '/api/admin/limits', { as: 'stranger', body: { storageMb: 0 } });
  await refused(400, 'PATCH', '/api/admin/limits', { as: 'owner', body: { storageMb: 3 } });

  const before = await read<Limits>('GET', '/api/admin/limits', { as: 'owner' });
  await read('PATCH', '/api/admin/limits', { as: 'owner', body: { fileMb: 100 } });
  await refused(413, 'POST', '/api/uploads', { as: 'owner', body: { ...body, size: 101 * mb } });
  await read('PATCH', '/api/admin/limits', { as: 'owner', body: before });
});

test('admins see the files of everyone, and not what is encrypted', { skip }, async () => {
  const name = `${run}-staff`;
  const open = await upload(text('for staff too'), { name, audience: 'password' }, 'stranger');
  const locked = await upload(text('locked'.padEnd(30)), { name, encrypted: true }, 'stranger');
  await refused(403, 'GET', '/api/admin/files', { as: 'stranger' });
  await refused(403, 'GET', `/api/admin/files/${open.id}/raw`, { as: 'stranger' });

  const { files: seen } = await read<StaffFilePage>('GET', `/api/admin/files?word=${name}`, { as: 'owner' });
  assert.deepEqual(new Set(seen.map(({ id }) => id)), new Set([open.id, locked.id]));
  assert.equal(seen[0]!.person.id, idOf('stranger'));
  assert.ok(!JSON.stringify(seen).includes(open.password!));
  assert.equal(await (await call('GET', `/api/admin/files/${open.id}/raw`, { as: 'owner' })).text(), 'for staff too');
  await refused(403, 'GET', `/api/admin/files/${locked.id}/raw`, { as: 'owner' });
  await read('DELETE', `/api/admin/files/${locked.id}`, { as: 'owner' });
  assert.equal((await call('GET', `/raw/${codeOf(locked)}`)).status, 404);
});

test('someone who tries many codes is stopped', { skip }, async () => {
  const file = await upload(text('hidden'));
  const headers = { 'x-forwarded-for': `${run}-scanner` };
  await Promise.all(Array.from({ length: 60 }, (_, index) => call('GET', `/raw/${run}${index}`, { headers })));
  assert.equal((await call('GET', `/raw/${codeOf(file)}`, { headers })).status, 404);
  assert.equal((await call('GET', `/raw/${codeOf(file)}`)).status, 200);
});
