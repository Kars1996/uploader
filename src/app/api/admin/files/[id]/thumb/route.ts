import { findAnyFile } from '@/lib/files/staff';
import { readId } from '@/lib/server/ids';
import { routeForAdmin } from '@/lib/server/route';
import { thumbPath } from '@/lib/storage/disk';
import { sendFile } from '@/lib/storage/send';

export const GET = routeForAdmin(async ({ request, params }) => {
  const { id, name } = await findAnyFile(readId(params.id!));
  return sendFile({ request, place: thumbPath(id), name, type: 'image/webp' });
});
