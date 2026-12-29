import { addRequestInput } from '@/lib/contract';
import { addRequest, listRequests } from '@/lib/requests/requests';
import { readBody, routeForUploader } from '@/lib/server/route';

export const GET = routeForUploader(({ viewer }) => listRequests(viewer.id));

export const POST = routeForUploader(async ({ request, viewer }) =>
  addRequest(viewer.id, await readBody(request, addRequestInput))
);
