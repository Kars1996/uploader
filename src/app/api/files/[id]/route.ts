import { changeFileInput } from '@/lib/contract';
import { changeFile } from '@/lib/files/change';
import { deleteOwnFile } from '@/lib/files/items';
import { readId } from '@/lib/server/ids';
import { readBody, routeForUploader } from '@/lib/server/route';

export const PATCH = routeForUploader(async ({ request, params, viewer }) =>
  changeFile(viewer.id, readId(params.id!), await readBody(request, changeFileInput))
);

export const DELETE = routeForUploader(({ params, viewer }) => deleteOwnFile(viewer.id, readId(params.id!)));
