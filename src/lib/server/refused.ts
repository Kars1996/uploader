import type { ErrorCode, Refusal } from '@/lib/contract';

const STATUS: Record<ErrorCode, number> = {
  bad_request: 400,
  signed_out: 401,
  not_allowed: 403,
  not_found: 404,
  taken: 409,
  too_big: 413,
  full: 507,
  wrong_password: 403,
  too_many_tries: 429,
  server_error: 500
};

/** Throw it anywhere in a request to answer with a refusal. `message` is shown to the person. */
export class Refused extends Error {
  readonly code: ErrorCode;
  readonly extra: Pick<Refusal, 'triesLeft'>;

  constructor(code: ErrorCode, message: string, extra: Pick<Refusal, 'triesLeft'> = {}) {
    super(message);
    this.code = code;
    this.extra = extra;
  }

  get status() {
    return STATUS[this.code];
  }

  answer() {
    const body: Refusal = { error: this.code, message: this.message, ...this.extra };
    return Response.json(body, { status: this.status });
  }
}

export function notFound(): never {
  throw new Refused('not_found', 'That was not found. It may have been deleted.');
}
