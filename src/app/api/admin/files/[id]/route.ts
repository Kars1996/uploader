import { and, eq } from 'drizzle-orm';

import { files } from '@/db/schema';
import { isLive } from '@/lib/files/items';
import { readId } from '@/lib/server/ids';
import { routeForAdmin } from '@/lib/server/route';
import { deleteFiles } from '@/lib/storage/cleanup';

export const DELETE = routeForAdmin(async ({ params }) => {
  await deleteFiles(and(eq(files.id, readId(params.id!)), isLive())!);
});
