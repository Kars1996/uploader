import { savePart } from '@/lib/files/uploads';
import { readId, readPartNumber } from '@/lib/server/ids';
import { routeForUploader } from '@/lib/server/route';

export const PUT = routeForUploader(({ request, params, viewer }) =>
  savePart(viewer.id, readId(params.id!), { part: readPartNumber(params.part!), body: request.body })
);
