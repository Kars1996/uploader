import { startUploadInput } from '@/lib/contract';
import { startUpload } from '@/lib/files/uploads';
import { readBody, routeForUploader } from '@/lib/server/route';

export const POST = routeForUploader(async ({ request, viewer }) =>
  startUpload(viewer.id, await readBody(request, startUploadInput))
);
