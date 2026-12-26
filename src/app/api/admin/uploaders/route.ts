import { personInput } from '@/lib/contract';
import { addUploader, listUploaders } from '@/lib/people/uploaders';
import { readBody, routeForAdmin } from '@/lib/server/route';

export const GET = routeForAdmin(() => listUploaders());

export const POST = routeForAdmin(async ({ request }) => {
  await addUploader((await readBody(request, personInput)).value);
  return listUploaders();
});
