import { sendPart } from '@/lib/requests/ask';
import { routeForAsk } from '@/lib/server/ask-route';
import { readId, readPartNumber } from '@/lib/server/ids';

export const PUT = routeForAsk(({ request, params, asked }) =>
  sendPart(asked, readId(params.id!), { part: readPartNumber(params.part!), body: request.body })
);
