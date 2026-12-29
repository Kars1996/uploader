import { ApiError, readAnswer } from '@/lib/api';
import type { FileItem, SentFile } from '@/lib/contract';
import { decryptFile, readFileKey, readSentKey } from '@/lib/crypto/file-key';

import { readSavedKey } from './saved-keys';

/** Collects a body and tells how far it is. */
async function collect(body: ReadableStream<Uint8Array>, size: number, onProgress?: (done: number) => void) {
  let read = 0;
  const counted = body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(bytes, controller) {
        read += bytes.length;
        onProgress?.(read / size);
        controller.enqueue(bytes);
      }
    })
  );
  return new Response(counted).blob();
}

async function fetchBody(address: string, signal?: AbortSignal) {
  const response = await fetch(address, { signal, cache: 'no-store' });
  if (!response.ok) await readAnswer(response);
  return response.body;
}

function keyMissing(): never {
  throw new ApiError({ error: 'bad_request', message: 'The key to this file is not in this browser.' });
}

/** Gets the bytes of a file, decrypted with the key in this browser. */
export async function readFile(file: FileItem, onProgress?: (done: number) => void, signal?: AbortSignal) {
  const { size, type } = file;
  const body = await fetchBody(`/api/files/${file.id}/raw`, signal);
  if (!body || !size) return new Blob([], { type });
  if (!file.encrypted) {
    const blob = await collect(body, size, onProgress);
    return blob.slice(0, blob.size, type);
  }
  const key = (await readFileKey(readSavedKey(file.id) ?? '')) ?? keyMissing();
  return decryptFile({ key, body, size, type, onProgress });
}

/** Gets what was sent for one thing of a request, decrypted with the request's key in this browser. */
export async function readSentFile(requestId: string, wantId: string, { size, type, salt }: SentFile) {
  const key = (await readSentKey(readSavedKey(requestId) ?? '', salt)) ?? keyMissing();
  const body = await fetchBody(`/api/requests/sent/${wantId}`);
  return decryptFile({ key, body: body!, size, type });
}

export function saveBlob(blob: Blob, name: string) {
  const address = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = address;
  link.download = name;
  link.click();
  // Some browsers start reading the address only after the click is over.
  setTimeout(() => URL.revokeObjectURL(address), 60_000);
}
