import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PART_SIZE } from '@/constants';
import {
  countParts,
  decryptFile,
  encryptedSize,
  encryptPart,
  makeFileKey,
  plainSize,
  readFileKey,
  readSentKey
} from '@/lib/crypto/file-key';

async function encrypt(plain: Uint8Array<ArrayBuffer>, key: CryptoKey) {
  const count = countParts(plain.length);
  const parts = [];
  for (let part = 0; part < count; part += 1) {
    const bytes = plain.slice(part * PART_SIZE, (part + 1) * PART_SIZE);
    parts.push(await encryptPart(key, bytes, part, part === count - 1));
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

function decrypt(bytes: Uint8Array<ArrayBuffer>, key: CryptoKey) {
  return decryptFile({ key, body: new Blob([bytes]).stream(), size: bytes.length, type: 'text/plain' });
}

const key = (await readFileKey(makeFileKey()))!;

for (const size of [0, 1, PART_SIZE - 1, PART_SIZE, PART_SIZE + 1, PART_SIZE * 2 + 5]) {
  test(`a file of ${size} bytes comes back the same`, async () => {
    const plain = new Uint8Array(size).map((_, index) => index % 251);
    const encrypted = await encrypt(plain, key);
    assert.equal(encrypted.length, encryptedSize(size));
    assert.equal(plainSize(encrypted.length), size);
    const back = new Uint8Array(await (await decrypt(encrypted, key)).arrayBuffer());
    assert.equal(Buffer.compare(back, plain), 0);
  });
}

test('a file that was cut short, changed or opened with another key fails', async () => {
  const encrypted = await encrypt(new Uint8Array(PART_SIZE * 2), key);
  await assert.rejects(decrypt(encrypted.slice(0, PART_SIZE + 16), key));
  const changed = encrypted.slice();
  changed[100]! ^= 1;
  await assert.rejects(decrypt(changed, key));
  await assert.rejects(decrypt(encrypted, (await readFileKey(makeFileKey()))!));
});

test('each salt makes its own key from the one of a request', async () => {
  const shared = makeFileKey();
  const salt = makeFileKey();
  const encrypted = await encrypt(new Uint8Array([1, 2, 3]), (await readSentKey(shared, salt))!);
  const back = await decrypt(encrypted, (await readSentKey(shared, salt))!);
  assert.deepEqual(new Uint8Array(await back.arrayBuffer()), new Uint8Array([1, 2, 3]));
  await assert.rejects(decrypt(encrypted, (await readSentKey(shared, makeFileKey()))!));
});

test('text that is not a key gives nothing', async () => {
  for (const text of ['', 'short', `${makeFileKey()}a`, '!'.repeat(22)]) assert.equal(await readFileKey(text), null);
});
