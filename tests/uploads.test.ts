import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PART_SIZE, TAG_SIZE } from '@/constants';
import { ApiError } from '@/lib/api';
import type { FileItem, StartUploadInput } from '@/lib/contract';
import { encryptedSize, makeFileKey, readFileKey } from '@/lib/crypto/file-key';
import { createUploadQueue, type Job, type NewUpload } from '@/lib/uploads/queue';
import { createSender } from '@/lib/uploads/sender';
import type { Transport } from '@/lib/uploads/transport';

type FileTransport = Transport<StartUploadInput, FileItem>;

const FILE = { id: 'file' } as FileItem;

function refuse(error: ApiError['code']) {
  return new ApiError({ error, message: error });
}

/** Keeps what is sent. Each problem is thrown once, before a request that would have worked. */
function fakeTransport(problems: { start?: ApiError[]; part?: ApiError[]; finish?: ApiError[] } = {}) {
  const calls: string[] = [];
  const sizes: number[] = [];

  function answer(name: string, queue: ApiError[] = []) {
    calls.push(name);
    const problem = queue.shift();
    if (problem) throw problem;
  }

  const transport: FileTransport = {
    async start() {
      answer('start', problems.start);
      return { id: 'upload', partSize: PART_SIZE };
    },
    async sendPart({ part, bytes, onSent }) {
      answer(`part ${part}`, problems.part);
      sizes.push(bytes.byteLength);
      onSent(bytes.byteLength);
    },
    async finish() {
      answer('finish', problems.finish);
      return FILE;
    },
    cancel: () => void calls.push('cancel')
  };
  return { transport, calls, sizes };
}

function makeSender(
  size: number,
  transport: FileTransport,
  key: CryptoKey | null = null,
  signal = new AbortController().signal
) {
  const pauses: number[] = [];
  const sender = createSender({
    blob: new Blob([new Uint8Array(size)]),
    input: { size: key ? encryptedSize(size) : size } as StartUploadInput,
    key,
    transport,
    signal,
    pause: async (ms) => void pauses.push(ms)
  });
  return { sender, pauses };
}

test('sends the parts in order and reports how far it is', async () => {
  const { transport, calls, sizes } = fakeTransport();
  const progress: number[] = [];
  const { sender } = makeSender(PART_SIZE + 10, transport);

  assert.equal(await sender.send((done) => progress.push(done)), FILE);
  assert.deepEqual(calls, ['start', 'part 0', 'part 1', 'finish']);
  assert.deepEqual(sizes, [PART_SIZE, 10]);
  assert.equal(progress.at(-1), 1);
});

test('sends no part for an empty file, but one for an empty encrypted file', async () => {
  const plain = fakeTransport();
  await makeSender(0, plain.transport).sender.send(() => {});
  assert.deepEqual(plain.calls, ['start', 'finish']);

  const encrypted = fakeTransport();
  const key = await readFileKey(makeFileKey());
  await makeSender(0, encrypted.transport, key).sender.send(() => {});
  assert.deepEqual(encrypted.sizes, [TAG_SIZE]);
});

test('sends as many encrypted bytes as it announced', async () => {
  const { transport, sizes } = fakeTransport();
  const key = await readFileKey(makeFileKey());
  await makeSender(PART_SIZE * 2, transport, key).sender.send(() => {});
  assert.deepEqual(sizes, [PART_SIZE + TAG_SIZE, PART_SIZE + TAG_SIZE]);
});

test('waits longer after each failure and sends the same part again', async () => {
  const { transport, calls } = fakeTransport({ part: [refuse('server_error'), refuse('too_many_tries')] });
  const { sender, pauses } = makeSender(10, transport);

  await sender.send(() => {});
  assert.deepEqual(calls, ['start', 'part 0', 'part 0', 'part 0', 'finish']);
  assert.deepEqual(pauses, [1000, 2000]);
});

test('does not try again when the server says the file is too big or there is no room', async () => {
  for (const code of ['too_big', 'full'] as const) {
    const { transport, calls } = fakeTransport({ start: [refuse(code)] });
    const { sender, pauses } = makeSender(10, transport);
    await assert.rejects(
      sender.send(() => {}),
      { code }
    );
    assert.deepEqual(calls, ['start']);
    assert.deepEqual(pauses, []);
  }
});

test('goes on from the part that failed', async () => {
  const { transport, calls } = fakeTransport({ finish: [refuse('bad_request')] });
  const { sender } = makeSender(10, transport);
  await assert.rejects(sender.send(() => {}));

  await sender.send(() => {});
  assert.deepEqual(calls, ['start', 'part 0', 'finish', 'finish']);
});

test('starts over when the server threw the upload away', async () => {
  const { transport, calls } = fakeTransport({ finish: [refuse('not_found')] });
  const { sender } = makeSender(10, transport);
  await assert.rejects(sender.send(() => {}));

  await sender.send(() => {});
  assert.deepEqual(calls, ['start', 'part 0', 'finish', 'start', 'part 0', 'finish']);
});

test('throws away an upload that was cancelled while it started', async () => {
  const controller = new AbortController();
  const { transport, calls } = fakeTransport();
  const { start } = transport;
  transport.start = (input) => {
    controller.abort();
    return start(input);
  };
  const { sender } = makeSender(10, transport, null, controller.signal);
  await assert.rejects(sender.send(() => {}));
  assert.deepEqual(calls, ['start', 'cancel']);
});

function makeUpload(id: string): NewUpload {
  return { id, kind: 'file', name: id, type: '', size: 1, folderId: null, encrypted: false, replaces: null };
}

/** A job that ends when the test says so. */
function makeJob() {
  let run = Promise.withResolvers<FileItem>();
  const job: Job = {
    run: () => run.promise,
    stop() {
      run.reject(new Error('Stopped.'));
      return true;
    }
  };
  return {
    job,
    finish: () => run.resolve(FILE),
    fail() {
      run.reject(new Error('It broke.'));
      run = Promise.withResolvers();
    }
  };
}

function makeQueue(limit: number, ids: string[]) {
  const queue = createUploadQueue(limit);
  const jobs = ids.map(() => makeJob());
  const results = queue.add(ids.map((id, index) => ({ upload: makeUpload(id), job: jobs[index]!.job })));
  return { queue, jobs, results, statuses: () => queue.getUploads().map(({ status }) => status) };
}

test('runs a few uploads at a time, first come first served', async () => {
  const { jobs, results, statuses } = makeQueue(2, ['one', 'two', 'three']);
  assert.deepEqual(statuses(), ['sending', 'sending', 'waiting']);

  jobs[1]!.finish();
  assert.equal(await results[1], FILE);
  assert.deepEqual(statuses(), ['sending', 'done', 'sending']);
});

test('keeps a failed upload with its reason, and goes on with the next', async () => {
  const { queue, jobs, results, statuses } = makeQueue(1, ['one', 'two']);
  jobs[0]!.fail();
  assert.equal(await results[0], null);
  assert.deepEqual(statuses(), ['failed', 'sending']);
  assert.equal(queue.getUploads()[0]!.problem, 'It broke.');

  jobs[1]!.finish();
  await results[1];
  const again = queue.retry('one');
  assert.deepEqual(statuses(), ['sending', 'done']);
  jobs[0]!.finish();
  assert.equal(await again, FILE);
});

test('a cancelled upload leaves the list and makes room for the next', async () => {
  const { queue, results, statuses } = makeQueue(1, ['one', 'two']);
  queue.cancel('one');
  assert.equal(await results[0], null);
  assert.deepEqual(statuses(), ['sending']);
});

test('progress never goes back', async () => {
  const queue = createUploadQueue(1);
  const shown: number[] = [];
  queue.subscribe(() => shown.push(queue.getUploads()[0]!.done));
  const job: Job = {
    stop: () => true,
    async run(report) {
      report({ done: 0.6 });
      report({ done: 0.2 });
      return FILE;
    }
  };
  await Promise.all(queue.add([{ upload: makeUpload('one'), job }]));
  assert.deepEqual(
    shown,
    shown.toSorted((before, after) => before - after)
  );
  assert.equal(shown.at(-1), 1);
});
