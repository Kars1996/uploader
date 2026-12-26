import { AUDIENCES, LIFETIMES } from '@/constants';
import type { NewUploadSettings } from '@/lib/uploads/jobs';

export const NEW_UPLOADS_COOKIE = 'uploader-new-uploads';
export const VIEW_COOKIE = 'uploader-view';

export type View = 'list' | 'grid';

/** Reads what `writeNewUploads` made. Anything it doesn't know becomes the first choice. */
export function readNewUploads(text = ''): NewUploadSettings {
  const [lifetime, audience, encrypted] = text.split(' ');
  return {
    lifetime: LIFETIMES.find((value) => value === lifetime) ?? 'week',
    audience: AUDIENCES.find((value) => value === audience) ?? 'anyone',
    encrypted: encrypted === 'encrypted'
  };
}

export function writeNewUploads({ lifetime, audience, encrypted }: NewUploadSettings) {
  return [lifetime, audience, encrypted ? 'encrypted' : 'plain'].join(' ');
}
