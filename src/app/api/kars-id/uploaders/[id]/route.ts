import { karsUploaderInput } from '@/lib/contract';
import { setUploader } from '@/lib/people/uploaders';
import { routeForKarsId } from '@/lib/server/kars-id-route';
import { readBody } from '@/lib/server/route';

export const PUT = routeForKarsId<{ id: string }>(async (request, { id }) => {
  await setUploader(id, await readBody(request, karsUploaderInput));
});
