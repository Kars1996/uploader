import { removeGuest } from '@/lib/files/change';
import { readId } from '@/lib/server/ids';
import { routeForUploader } from '@/lib/server/route';

export const DELETE = routeForUploader(({ params, viewer }) =>
  removeGuest(viewer.id, readId(params.id!), params.value!)
);
