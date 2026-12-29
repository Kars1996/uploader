import { ApiError, callApi, readAnswer } from '@/lib/api';
import type { FileItem, SendInput, StartedUpload, StartUploadInput } from '@/lib/contract';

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
export type Transport<Input, Finished> = {
  start: (input: Input) => Promise<StartedUpload>;
  sendPart: (sending: SendingPart) => Promise<void>;
  finish: (uploadId: string) => Promise<Finished>;
  cancel: (uploadId: string) => void;
};

// `fetch` can't tell how much of a body was sent.
function sendPart(uploads: string, { uploadId, part, bytes, signal, onSent }: SendingPart) {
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
    request.open('PUT', `/api${uploads}/${uploadId}/${part}`);
    request.setRequestHeader('content-type', 'application/octet-stream');
    request.send(bytes);
    watch();
  });
}

/** `uploads` is where the requests go, after `/api`. */
function createTransport<Input, Finished>(uploads: string): Transport<Input, Finished> {
  return {
    start: (input) => callApi('POST', uploads, input),
    sendPart: (sending) => sendPart(uploads, sending),
    finish: (uploadId) => callApi('POST', `${uploads}/${uploadId}/finish`),
    cancel(uploadId) {
      // The server clears uploads that were never finished, so a lost answer is fine.
      callApi('DELETE', `${uploads}/${uploadId}`).catch(() => {});
    }
  };
}

export const transport = createTransport<StartUploadInput, FileItem>('/uploads');

/** For someone who sends files to a request. */
export function createAskTransport(code: string) {
  return createTransport<SendInput, void>(`/ask/${code}/uploads`);
}
