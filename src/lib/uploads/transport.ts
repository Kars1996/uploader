import { ApiError, callApi, readAnswer } from '@/lib/api';
import type { FileItem, StartedUpload, StartUploadInput } from '@/lib/contract';

const STALLED_MS = 60_000;

type SendingPart = {
  uploadId: string;
  part: number;
  bytes: ArrayBuffer;
  signal: AbortSignal;
  /** Gets how many bytes of this part were sent. */
  onSent: (bytes: number) => void;
};

/** The requests of one upload. Tests replace it. */
export type Transport = {
  start: (input: StartUploadInput) => Promise<StartedUpload>;
  sendPart: (sending: SendingPart) => Promise<void>;
  finish: (uploadId: string) => Promise<FileItem>;
  cancel: (uploadId: string) => void;
};

// `fetch` can't tell how much of a body was sent.
function sendPart({ uploadId, part, bytes, signal, onSent }: SendingPart) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    let stalled: ReturnType<typeof setTimeout>;

    function abort() {
      request.abort();
    }
    function watch() {
      clearTimeout(stalled);
      stalled = setTimeout(abort, STALLED_MS);
    }
    function lose() {
      reject(
        signal.aborted
          ? signal.reason
          : new ApiError({ error: 'server_error', message: 'The connection was lost. Try again.' })
      );
    }

    request.upload.onprogress = (event) => {
      watch();
      onSent(event.loaded);
    };
    request.onload = () => {
      const { status, responseText } = request;
      readAnswer<void>(new Response(status === 204 ? null : responseText, { status })).then(resolve, reject);
    };
    request.onerror = lose;
    request.onabort = lose;
    request.onloadend = () => {
      clearTimeout(stalled);
      signal.removeEventListener('abort', abort);
    };

    signal.addEventListener('abort', abort);
    request.open('PUT', `/api/uploads/${uploadId}/${part}`);
    request.setRequestHeader('content-type', 'application/octet-stream');
    request.send(bytes);
    watch();
  });
}

export const transport: Transport = {
  start: (input) => callApi('POST', '/uploads', input),
  sendPart,
  finish: (uploadId) => callApi('POST', `/uploads/${uploadId}/finish`),
  cancel(uploadId) {
    // The server clears uploads that were never finished, so a lost answer is fine.
    callApi('DELETE', `/uploads/${uploadId}`).catch(() => {});
  }
};
