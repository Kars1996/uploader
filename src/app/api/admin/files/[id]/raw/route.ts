import { findAnyFile } from '@/lib/files/staff';
import { readId } from '@/lib/server/ids';
import { Refused } from '@/lib/server/refused';
import { routeForAdmin } from '@/lib/server/route';
import { filePath } from '@/lib/storage/disk';
import { sendFile } from '@/lib/storage/send';

export const GET = routeForAdmin(async ({ request, params }) => {
  const { id, name, type, encrypted } = await findAnyFile(readId(params.id!));
  if (encrypted) throw new Refused('not_allowed', 'Only the full link can unlock it.');
  return sendFile({ request, place: filePath(id), name, type });
});
