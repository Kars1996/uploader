import { env } from '@/lib/env';
import { answerSettings } from '@/lib/people/settings';
import { routeForUploader } from '@/lib/server/route';

export const GET = routeForUploader(async ({ viewer }) => {
  const { key } = await answerSettings(viewer.id);
  const config = {
    Version: '15.0.0',
    Name: 'Uploader',
    DestinationType: 'ImageUploader, TextUploader, FileUploader',
    RequestMethod: 'POST',
    RequestURL: `${env.url}/up`,
    Headers: { Key: key },
    Body: 'MultipartFormData',
    FileFormName: 'file',
    URL: '{response}',
    ErrorMessage: '{response}'
  };
  return new Response(JSON.stringify(config, null, 2), {
    headers: {
      'cache-control': 'private, no-store',
      'content-disposition': 'attachment; filename="uploader.sxcu"',
      'content-type': 'application/json'
    }
  });
});
