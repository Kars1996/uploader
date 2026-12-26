import { savePart } from '@/lib/files/uploads';
import { readId } from '@/lib/server/ids';
import { notFound } from '@/lib/server/refused';
import { routeForUploader } from '@/lib/server/route';

export const PUT = routeForUploader(({ request, params, viewer }) => {
  const part = params.part!;
  if (!/^\d{1,7}$/.test(part)) notFound();
  return savePart(viewer.id, readId(params.id!), Number(part), request.body);
});
