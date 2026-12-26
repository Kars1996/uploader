import { listInvited } from '@/lib/people/uploaders';
import { routeForKarsId } from '@/lib/server/kars-id-route';

export const GET = routeForKarsId(async () => ({ uploaders: await listInvited() }));
