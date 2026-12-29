import { changeRequestInput } from '@/lib/contract';
import { changeRequest, listRequests, removeRequest } from '@/lib/requests/requests';
import { readId } from '@/lib/server/ids';
import { readBody, routeForUploader } from '@/lib/server/route';

export const PATCH = routeForUploader(async ({ request, params, viewer }) => {
  await changeRequest(viewer.id, readId(params.id!), await readBody(request, changeRequestInput));
  return listRequests(viewer.id);
});

export const DELETE = routeForUploader(({ params, viewer }) => removeRequest(viewer.id, readId(params.id!)));
