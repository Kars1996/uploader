import { changeLimitsInput } from '@/lib/contract';
import { readBody, routeForAdmin } from '@/lib/server/route';
import { changeLimits, getLimits } from '@/lib/storage/limits';

export const GET = routeForAdmin(() => getLimits());

export const PATCH = routeForAdmin(async ({ request }) => changeLimits(await readBody(request, changeLimitsInput)));
