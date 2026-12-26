import { cancelUpload } from '@/lib/files/uploads';
import { readId } from '@/lib/server/ids';
import { routeForUploader } from '@/lib/server/route';

export const DELETE = routeForUploader(({ params, viewer }) => cancelUpload(viewer.id, readId(params.id!)));
