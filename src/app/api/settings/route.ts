import { changeSettingsInput } from '@/lib/contract';
import { answerSettings, changeSettings } from '@/lib/people/settings';
import { readBody, routeForUploader } from '@/lib/server/route';

export const GET = routeForUploader(({ viewer }) => answerSettings(viewer.id));

export const PATCH = routeForUploader(async ({ request, viewer }) => {
  await changeSettings(viewer.id, await readBody(request, changeSettingsInput));
  return answerSettings(viewer.id);
});
