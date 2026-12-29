import { TAG_SIZE } from '@/constants';
import { ApiError } from '@/lib/api';
import type { StartedUpload } from '@/lib/contract';
import { encryptPart } from '@/lib/crypto/file-key';

import { pauseUntilOnline, withRetries, type Pause } from './retry';
import type { Transport } from './transport';

type SenderOptions<Input, Finished> = {
  /** The bytes before they are encrypted. */
  blob: Blob;
  input: Input;
  /** Encrypts each part. `null` sends the file as it is. */
  key: CryptoKey | null;
  transport: Transport<Input, Finished>;
  signal: AbortSignal;
  pause?: Pause;
};

export type Sender<Finished> = {
  /** Sends the file. After a failure, call it again to go on from the part that failed. */
  send: (onProgress: (done: number) => void) => Promise<Finished>;
  /** Tells the server to throw away what it has. */
  discard: () => void;
  isFinishing: () => boolean;
};

async function readPart(blob: Blob, from: number, to: number) {
  try {
    return await blob.slice(from, to).arrayBuffer();
  } catch {
    throw new Error("This file can't be read. It was moved or changed.");
  }
}

export function createSender<Input extends { size: number }, Finished>({
  blob,
  input,
  key,
  transport,
  signal,
  pause = pauseUntilOnline
}: SenderOptions<Input, Finished>): Sender<Finished> {
  let started: StartedUpload | null = null;
  let nextPart = 0;
  let isFinishing = false;

  function retrying<Result>(work: () => Promise<Result>) {
    return withRetries(work, signal, pause);
  }

  async function start() {
    const answer = await retrying(() => transport.start(input));
    if (signal.aborted) transport.cancel(answer.id);
    signal.throwIfAborted();
    return answer;
  }

  async function sendParts({ id, partSize }: StartedUpload, onProgress: (done: number) => void) {
    const sentSize = partSize + (key ? TAG_SIZE : 0);
    const count = Math.ceil(input.size / sentSize);
    while (nextPart < count) {
      const part = nextPart;
      const plain = await readPart(blob, part * partSize, (part + 1) * partSize);
      const bytes = key ? await encryptPart(key, plain, part, part === count - 1) : plain;
      await retrying(() =>
        transport.sendPart({
          uploadId: id,
          part,
          bytes,
          signal,
          onSent: (sent) => onProgress(Math.min(1, (part * sentSize + sent) / input.size))
        })
      );
      nextPart += 1;
    }
  }

  return {
    async send(onProgress) {
      try {
        started ??= await start();
        const { id } = started;
        await sendParts(started, onProgress);
        signal.throwIfAborted();
        isFinishing = true;
        return await retrying(() => transport.finish(id));
      } catch (error) {
        isFinishing = false;
        if (error instanceof ApiError && error.code === 'not_found') {
          started = null;
          nextPart = 0;
        }
        throw error;
      }
    },
    discard() {
      if (started) transport.cancel(started.id);
    },
    isFinishing: () => isFinishing
  };
}
