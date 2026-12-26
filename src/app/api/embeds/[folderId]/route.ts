import { getEmbeds, removeEmbed } from '@/lib/embeds/embeds';
import { readId } from '@/lib/server/ids';
import { routeForUploader } from '@/lib/server/route';

export const DELETE = routeForUploader(async ({ params, viewer }) => {
  await removeEmbed(viewer.id, readId(params.folderId!));
  return getEmbeds(viewer.id);
});
