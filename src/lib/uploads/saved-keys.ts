// The keys of encrypted files never leave this browser. Each one is the end of a link.

const PREFIX = 'uploader-key:';

/** Keeps a link whole until the page closes when the browser can't store anything. */
const unsaved = new Map<string, string>();

export function saveKey(fileId: string, key: string) {
  try {
    localStorage.setItem(PREFIX + fileId, key);
  } catch {
    unsaved.set(fileId, key);
  }
}

export function readSavedKey(fileId: string) {
  if (unsaved.has(fileId)) return unsaved.get(fileId)!;
  try {
    return localStorage.getItem(PREFIX + fileId);
  } catch {
    return null;
  }
}

export function forgetKey(fileId: string) {
  unsaved.delete(fileId);
  try {
    localStorage.removeItem(PREFIX + fileId);
  } catch {
    // Nothing was stored either.
  }
}
