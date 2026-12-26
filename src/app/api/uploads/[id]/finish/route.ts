import { finishUpload } from '@/lib/files/uploads';
import { readId } from '@/lib/server/ids';
import { routeForUploader } from '@/lib/server/route';

export const POST = routeForUploader(({ params, viewer }) => finishUpload(viewer.id, readId(params.id!)));
