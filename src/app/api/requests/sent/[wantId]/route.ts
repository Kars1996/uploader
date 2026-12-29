import { findSentFile } from '@/lib/requests/requests';
import { readId } from '@/lib/server/ids';
import { routeForUploader } from '@/lib/server/route';
import { filePath } from '@/lib/storage/disk';
import { sendFile } from '@/lib/storage/send';

export const GET = routeForUploader(async ({ request, params, viewer }) => {
  const { id, name, type } = await findSentFile(viewer.id, readId(params.wantId!));
  return sendFile({ request, place: filePath(id), name, type });
});
