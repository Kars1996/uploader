import { reportLink } from '@/lib/links/report';
import { findLink } from '@/lib/links/state';
import { originOf } from '@/lib/people/settings';
import { notFound } from '@/lib/server/refused';
import { answerWith } from '@/lib/server/route';
import { checkSameHost } from '@/lib/server/same-host';

export const POST = answerWith(async (request, { code }) => {
  checkSameHost(request);
  const { id, name, domain } = (await findLink(code!)) ?? notFound();
  await reportLink({ id, name, address: `${originOf(domain)}/${code}` });
});
