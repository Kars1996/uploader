import { changeUploaderInput } from '@/lib/contract';
import { limitUploader, listUploaders, removeUploader } from '@/lib/people/uploaders';
import { readId } from '@/lib/server/ids';
import { readBody, routeForAdmin } from '@/lib/server/route';

export const PATCH = routeForAdmin(async ({ request, params }) => {
  const { storageMb } = await readBody(request, changeUploaderInput);
  await limitUploader(readId(params.id!), storageMb);
  return listUploaders();
});

export const DELETE = routeForAdmin(async ({ params }) => {
  await removeUploader(readId(params.id!));
  return listUploaders();
});
