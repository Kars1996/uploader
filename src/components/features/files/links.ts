import { readSavedKey } from '@/lib/uploads/saved-keys';

/** Something with a link: a file, a secret or a request. */
export type Linked = { id: string; link: string; encrypted: boolean };

/** The end of an encrypted link was made in another browser, so this one can't unlock it. */
export function isKeyMissing({ id, encrypted }: Linked) {
  return encrypted && !readSavedKey(id);
}

/** The link as people read it, without `https://`. */
export function readLink({ id, link, encrypted }: Linked) {
  const key = encrypted && readSavedKey(id);
  return key ? `${link}#${key}` : link;
}

export function fullLink(linked: Linked) {
  const scheme = location.hostname === 'localhost' ? 'http' : 'https';
  return `${scheme}://${readLink(linked)}`;
}
