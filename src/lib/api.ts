import type { Refusal } from './contract';

/** A refused request. `message` is ready to show. */
export class ApiError extends Error {
  code: Refusal['error'];
  triesLeft?: number;

  constructor({ error, message, triesLeft }: Refusal) {
    super(message);
    this.code = error;
    this.triesLeft = triesLeft;
  }
}

const NO_ANSWER: Refusal = { error: 'server_error', message: 'Uploader did not answer. Try again.' };

/** Reads an answer, or throws what went wrong as an `ApiError`. */
export async function readAnswer<Answer>(response: Response): Promise<Answer> {
  if (response.status === 204) return undefined as Answer;
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(body?.message ? body : NO_ANSWER);
  return body;
}

/** Calls `/api` of this app. */
export async function callApi<Answer = void>(method: string, path: string, body?: unknown): Promise<Answer> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  }).catch(() => {
    throw new ApiError(NO_ANSWER);
  });
  return readAnswer<Answer>(response);
}
