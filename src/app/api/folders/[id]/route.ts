import { folderInput } from '@/lib/contract';
import { removeFolder, renameFolder } from '@/lib/files/folders';
import { readId } from '@/lib/server/ids';
import { readBody, routeForUploader } from '@/lib/server/route';

export const PATCH = routeForUploader(async ({ request, params, viewer }) =>
  renameFolder(viewer.id, readId(params.id!), (await readBody(request, folderInput)).name)
);

export const DELETE = routeForUploader(({ params, viewer }) => removeFolder(viewer.id, readId(params.id!)));
