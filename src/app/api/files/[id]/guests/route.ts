import { personInput } from '@/lib/contract';
import { addGuest } from '@/lib/files/change';
import { readId } from '@/lib/server/ids';
import { readBody, routeForUploader } from '@/lib/server/route';

export const POST = routeForUploader(async ({ request, params, viewer }) => {
  const { value } = await readBody(request, personInput);
  return addGuest(viewer.id, readId(params.id!), value);
});
