import { saveEmbedInput } from '@/lib/contract';
import { getEmbeds, saveEmbed } from '@/lib/embeds/embeds';
import { readBody, routeForUploader } from '@/lib/server/route';

export const GET = routeForUploader(({ viewer }) => getEmbeds(viewer.id));

export const PUT = routeForUploader(async ({ request, viewer }) => {
  const { folderId, embed } = await readBody(request, saveEmbedInput);
  await saveEmbed(viewer.id, folderId, embed);
  return getEmbeds(viewer.id);
});
