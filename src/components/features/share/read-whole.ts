import { decryptFile } from '@/lib/crypto/file-key';
import type { OpenFile } from '@/lib/contract';

type OnProgress = (done: number) => void;

/** Fetches the file one time. It may be gone from the server after that. */
export async function readWhole(file: OpenFile, onProgress: OnProgress): Promise<Blob> {
  const response = await fetch(file.raw, { cache: 'no-store' });
  if (!response.ok || !response.body) throw new Error('The file did not arrive.');

  let arrived = 0;
  const counted = response.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(bytes, controller) {
        arrived += bytes.length;
        onProgress(arrived / file.size);
        controller.enqueue(bytes);
      }
    })
  );
  const blob = await new Response(counted).blob();
  if (blob.size !== file.size) throw new Error('The file did not arrive complete.');
  return new Blob([blob], { type: file.type });
}

export async function decryptWhole(whole: Blob, key: CryptoKey, onProgress: OnProgress) {
  return decryptFile({ key, body: whole.stream(), size: whole.size, type: whole.type, onProgress });
}
