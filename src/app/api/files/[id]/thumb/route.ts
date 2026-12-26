import { findOwnFile } from '@/lib/files/items';
import { readId } from '@/lib/server/ids';
import { routeForUploader } from '@/lib/server/route';
import { thumbPath } from '@/lib/storage/disk';
import { sendFile } from '@/lib/storage/send';

export const GET = routeForUploader(async ({ request, params, viewer }) => {
  const { id, name } = await findOwnFile(viewer.id, readId(params.id!));
  return sendFile({ request, place: thumbPath(id), name, type: 'image/webp' });
});
