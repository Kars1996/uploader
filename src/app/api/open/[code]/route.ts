import { openInput } from '@/lib/contract';
import { openLink } from '@/lib/links/open';
import { answerWith, readBody } from '@/lib/server/route';
import { checkSameHost } from '@/lib/server/same-host';

export const POST = answerWith(async (request, { code }) => {
  checkSameHost(request);
  return openLink(code!, (await readBody(request, openInput)).password);
});
