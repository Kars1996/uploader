import { answerSettings, replaceKey } from '@/lib/people/settings';
import { routeForUploader } from '@/lib/server/route';

export const POST = routeForUploader(async ({ viewer }) => {
  await replaceKey(viewer.id);
  return answerSettings(viewer.id);
});
