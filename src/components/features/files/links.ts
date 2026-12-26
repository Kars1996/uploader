import type { FileItem } from '@/lib/contract';
import { readSavedKey } from '@/lib/uploads/saved-keys';

/** The end of an encrypted file's link was made in another browser, so this one can't unlock the file. */
export function isKeyMissing(file: FileItem) {
  return file.encrypted && !readSavedKey(file.id);
}

/** The link as people read it, without `https://`. */
export function readLink(file: FileItem) {
  const key = file.encrypted && readSavedKey(file.id);
  return key ? `${file.link}#${key}` : file.link;
}

export function fullLink(file: FileItem) {
  const scheme = location.hostname === 'localhost' ? 'http' : 'https';
  return `${scheme}://${readLink(file)}`;
}
