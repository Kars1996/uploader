import { PART_SIZE, TAG_SIZE } from '@/constants';

// A file is encrypted in parts with AES-GCM, so a large one never has to fit in memory. The nonce holds the
// number of the part and whether it is the last. Parts that were moved, or a file that was cut short, then fail.
// Each file has its own key, so a nonce is never used twice with one key.

const ENCRYPTED_PART = PART_SIZE + TAG_SIZE;

function toText(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

function toBytes(text: string) {
  return Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (letter) => letter.charCodeAt(0));
}

/** Makes a key as the text that goes after the `#` of a link. A salt is made the same way. */
export function makeFileKey() {
  return toText(crypto.getRandomValues(new Uint8Array(16)));
}

export function isFileKey(text: string) {
  return /^[\w-]{22}$/.test(text);
}

/** Returns `null` for text that is not a key. */
export async function readFileKey(text: string): Promise<CryptoKey | null> {
  if (!isFileKey(text)) return null;
  return crypto.subtle.importKey('raw', toBytes(text), 'AES-GCM', false, ['encrypt', 'decrypt']);
}

/** Many files are sent with the key of one request. A new salt for each makes a key that only that file has. */
export async function readSentKey(text: string, salt: string): Promise<CryptoKey | null> {
  if (!isFileKey(text)) return null;
  const shared = await crypto.subtle.importKey('raw', toBytes(text), 'HKDF', false, ['deriveKey']);
  const how = { name: 'HKDF', hash: 'SHA-256', salt: toBytes(salt), info: new Uint8Array() };
  return crypto.subtle.deriveKey(how, shared, { name: 'AES-GCM', length: 128 }, false, ['encrypt', 'decrypt']);
}

function nonceOf(part: number, isLast: boolean) {
  const nonce = new Uint8Array(12);
  new DataView(nonce.buffer).setUint32(7, part);
  nonce[11] = isLast ? 1 : 0;
  return nonce;
}

export function countParts(size: number) {
  return Math.max(1, Math.ceil(size / PART_SIZE));
}

/** How many bytes a file of this size takes once it is encrypted. */
export function encryptedSize(size: number) {
  return size + countParts(size) * TAG_SIZE;
}

/** The size of the file before it was encrypted. */
export function plainSize(size: number) {
  return size - Math.max(1, Math.ceil(size / ENCRYPTED_PART)) * TAG_SIZE;
}

export async function encryptPart(key: CryptoKey, bytes: BufferSource, part: number, isLast: boolean) {
  return crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonceOf(part, isLast) }, key, bytes);
}

type Decrypting = {
  key: CryptoKey;
  /** The encrypted bytes, from `raw`. */
  body: ReadableStream<Uint8Array>;
  /** The number of encrypted bytes. */
  size: number;
  type: string;
  /** Gets how much is done, from 0 to 1. */
  onProgress?: (done: number) => void;
};

/** Decrypts a whole file. It throws when the key is wrong or when bytes were changed or are missing. */
export async function decryptFile({ key, body, size, type, onProgress }: Decrypting): Promise<Blob> {
  const parts: ArrayBuffer[] = [];
  const buffer = new Uint8Array(Math.min(ENCRYPTED_PART, size));
  const reader = body.getReader();
  let held = 0;
  let read = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    for (let from = 0; from < value.length;) {
      const taken = value.subarray(from, from + buffer.length - held);
      buffer.set(taken, held);
      held += taken.length;
      from += taken.length;
      read += taken.length;
      if (held < buffer.length && read < size) continue;
      const iv = nonceOf(parts.length, read === size);
      parts.push(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, buffer.subarray(0, held)));
      held = 0;
    }
    onProgress?.(read / size);
  }
  if (read !== size) throw new Error('The file is not complete.');
  return new Blob(parts, { type });
}
