import { findOwnFile } from '@/lib/files/items';
import { readId } from '@/lib/server/ids';
import { routeForUploader } from '@/lib/server/route';
import { filePath } from '@/lib/storage/disk';
import { sendFile } from '@/lib/storage/send';

export const GET = routeForUploader(async ({ request, params, viewer }) => {
  const { id, name, type } = await findOwnFile(viewer.id, readId(params.id!));
  return sendFile({ request, place: filePath(id), name, type });
});
