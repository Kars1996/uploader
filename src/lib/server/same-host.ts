import { Refused } from './refused';

/** Links also work on other domains, so a request has to come from the host it goes to. */
export function checkSameHost(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get('host')) {
    throw new Refused('not_allowed', 'This request came from another site.');
  }
}
