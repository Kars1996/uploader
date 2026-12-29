import 'server-only';

import { findAsk, type Asked } from '@/lib/requests/ask';

import { Refused } from './refused';
import { answerWith } from './route';
import { checkSameHost } from './same-host';

type AskContext = { request: Request; params: Record<string, string>; asked: Asked };

/** A route for whoever has the link of a request. They need no account. */
export function routeForAsk(work: (context: AskContext) => Promise<object | void>) {
  return answerWith(async (request, params) => {
    checkSameHost(request);
    const asked = await findAsk(params.code!);
    if (!asked) throw new Refused('not_found', 'This link is closed.');
    return work({ request, params, asked });
  });
}
