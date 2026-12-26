import 'server-only';

import { ZodError, type z } from 'zod';

import type { Viewer } from '@/lib/contract';
import { getViewer } from '@/lib/auth/viewer';
import { env } from '@/lib/env';

import { Refused } from './refused';

type Params = Record<string, string>;
type Context<Known> = { params: Promise<Known> };
type Answer = Response | object | void;

/** Turns what `work` returns into JSON, and what it throws into a refusal. */
export function answerWith<Known = Params>(work: (request: Request, params: Known) => Promise<Answer>) {
  return async function handle(request: Request, { params }: Context<Known>) {
    try {
      const answer = await work(request, await params);
      if (answer === undefined) return new Response(null, { status: 204 });
      if (answer instanceof Response) return answer;
      return Response.json(answer, { headers: { 'cache-control': 'private, no-store' } });
    } catch (error) {
      if (error instanceof Refused) return error.answer();
      if (error instanceof ZodError) {
        return new Refused('bad_request', error.issues[0]?.message ?? 'That is not valid.').answer();
      }
      // The person left, so nobody reads the answer.
      if (request.signal.aborted) return new Response(null, { status: 499 });
      console.error(error);
      return new Refused('server_error', 'Something went wrong. Try again.').answer();
    }
  };
}

type SignedIn<Known> = { request: Request; params: Known; viewer: Viewer };

/** A route for people who may upload. Requests that change something must come from the app's own pages. */
export function routeForUploader<Known = Params>(work: (context: SignedIn<Known>) => Promise<Answer>) {
  return answerWith<Known>(async (request, params) => {
    if (request.method !== 'GET' && request.headers.get('origin') !== env.url) {
      throw new Refused('not_allowed', 'This request came from another site.');
    }
    const viewer = await getViewer();
    if (!viewer) throw new Refused('signed_out', 'Sign in again.');
    return work({ request, params, viewer });
  });
}

export function routeForAdmin<Known = Params>(work: (context: SignedIn<Known>) => Promise<Answer>) {
  return routeForUploader<Known>(async (context) => {
    if (!context.viewer.isAdmin) throw new Refused('not_allowed', 'Only an admin can do this.');
    return work(context);
  });
}

export async function readBody<Schema extends z.ZodType>(request: Request, schema: Schema): Promise<z.output<Schema>> {
  const body = await request.json().catch(() => {
    throw new Refused('bad_request', 'That is not valid.');
  });
  return schema.parse(body);
}
