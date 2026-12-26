import { reportLink } from '@/lib/links/report';
import { addressOf, createLimit } from '@/lib/server/limits';
import { Refused } from '@/lib/server/refused';
import { answerWith } from '@/lib/server/route';
import { checkSameHost } from '@/lib/server/same-host';

const reports = createLimit({ most: 5, minutes: 60 });
const allReports = createLimit({ most: 50, minutes: 60 });

export const POST = answerWith(async (request, { code }) => {
  checkSameHost(request);
  const visitor = addressOf(request.headers);
  if (!reports.left(visitor) || !allReports.left('all')) {
    throw new Refused('too_many_tries', 'Too many reports. Try again in an hour.');
  }
  reports.count(visitor);
  allReports.count('all');
  await reportLink(code!);
});
