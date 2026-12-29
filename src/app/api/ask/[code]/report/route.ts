import { reportLink } from '@/lib/links/report';
import { originOf } from '@/lib/people/settings';
import { routeForAsk } from '@/lib/server/ask-route';

export const POST = routeForAsk(({ asked: { request } }) => {
  const { id, name, domain, code } = request;
  return reportLink({ id, name, address: `${originOf(domain)}/ask/${code}` });
});
