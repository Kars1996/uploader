import { ApiError, readAnswer } from '@/lib/api';
import type { FileItem } from '@/lib/contract';
import { decryptFile, readFileKey } from '@/lib/crypto/file-key';

import { readSavedKey } from './saved-keys';

function rawAddress(file: FileItem) {
  return `/api/files/${file.id}/raw`;
}

/** Collects a body and tells how far it is. */
async function collect(body: ReadableStream<Uint8Array>, size: number, onProgress: (done: number) => void) {
  let read = 0;
  const counted = body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(bytes, controller) {
        read += bytes.length;
        onProgress(read / size);
        controller.enqueue(bytes);
      }
    })
  );
  return new Response(counted).blob();
}

/** Gets the bytes of a file, decrypted with the key in this browser. */
export async function readFile(file: FileItem, onProgress: (done: number) => void, signal?: AbortSignal) {
  const response = await fetch(rawAddress(file), { signal, cache: 'no-store' });
  if (!response.ok) await readAnswer(response);
  if (!response.body || !file.size) return new Blob([], { type: file.type });
  if (!file.encrypted) {
    const blob = await collect(response.body, file.size, onProgress);
    return blob.slice(0, blob.size, file.type);
  }
  const key = await readFileKey(readSavedKey(file.id) ?? '');
  if (!key) throw new ApiError({ error: 'bad_request', message: 'The key to this file is not in this browser.' });
  return decryptFile({ key, body: response.body, size: file.size, type: file.type, onProgress });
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
