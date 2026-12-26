import { listFiles } from '@/lib/files/items';
import { listFilesInput } from '@/lib/contract';
import { routeForUploader } from '@/lib/server/route';

export const GET = routeForUploader(({ request, viewer }) =>
  listFiles(viewer.id, listFilesInput.parse(Object.fromEntries(new URL(request.url).searchParams)))
);
