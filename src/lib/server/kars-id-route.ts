import 'server-only';

import { KarsIdError } from '@kars/id';

import { getKarsId } from '@/lib/auth/kars-id';

import { Refused } from './refused';
import { answerWith } from './route';

type Work<Known> = Parameters<typeof answerWith<Known>>[0];

/** A route that KARS ID calls for one of its admins. Its token opens it, so no session is needed. */
export function routeForKarsId<Known>(work: Work<Known>) {
  return answerWith<Known>(async (request, params) => {
    const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
    if (!token) throw new Refused('signed_out', 'The request has no token.');
    try {
      await getKarsId().readAdmin(token);
    } catch (error) {
      if (!(error instanceof KarsIdError) || error.code !== 'bad_token') throw error;
      throw new Refused('signed_out', 'KARS ID did not send this request.');
    }
    return work(request, params);
  });
}
