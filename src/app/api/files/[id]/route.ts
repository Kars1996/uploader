import { changeFileInput } from '@/lib/contract';
import { changeFile } from '@/lib/files/change';
import { isOwn } from '@/lib/files/items';
import { readId } from '@/lib/server/ids';
import { readBody, routeForUploader } from '@/lib/server/route';
import { deleteFiles } from '@/lib/storage/cleanup';

export const PATCH = routeForUploader(async ({ request, params, viewer }) =>
  changeFile(viewer.id, readId(params.id!), await readBody(request, changeFileInput))
);

export const DELETE = routeForUploader(async ({ params, viewer }) => {
  await deleteFiles(isOwn(viewer.id, readId(params.id!)));
});
