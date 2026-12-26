import { folderInput } from '@/lib/contract';
import { addFolder, listFolders } from '@/lib/files/folders';
import { readBody, routeForUploader } from '@/lib/server/route';

export const GET = routeForUploader(({ viewer }) => listFolders(viewer.id));

export const POST = routeForUploader(async ({ request, viewer }) =>
  addFolder(viewer.id, (await readBody(request, folderInput)).name)
);
