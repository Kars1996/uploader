import type { FileItem, RequestItem } from '@/lib/contract';
import { formatDay, formatTimeLeft } from '@/lib/format';
import type { Upload } from '@/lib/uploads/queue';

/** One row: a request, a file, an upload that is not a file yet, or a file with the upload that takes its place. */
export type Entry = { key: string; file: FileItem | null; upload: Upload | null; request: RequestItem | null };

export function makeFileEntry(file: FileItem, uploads: Upload[], keyOf: (fileId: string) => string): Entry {
  const upload = uploads.find(({ replaces, status }) => replaces === file.id && status !== 'done');
  return { key: keyOf(file.id), file, upload: upload ?? null, request: null };
}

export function makeUploadEntry(upload: Upload): Entry {
  return { key: upload.id, file: null, upload, request: null };
}

export function makeRequestEntry(request: RequestItem): Entry {
  return { key: request.id, file: null, upload: null, request };
}

/** New uploads come first, and stay in their place once they are files. Then nothing jumps. */
export function listEntries(files: FileItem[], uploads: Upload[], keyOf: (fileId: string) => string): Entry[] {
  const entries = files.map((file) => makeFileEntry(file, uploads, keyOf));
  const byKey = new Map(entries.map((entry) => [entry.key, entry]));
  const fresh = uploads
    .filter(({ replaces }) => !replaces)
    .flatMap((upload) => {
      if (upload.status !== 'done') return [makeUploadEntry(upload)];
      return byKey.get(upload.id) ?? [];
    });
  const freshKeys = new Set(fresh.map(({ key }) => key));
  return [...fresh, ...entries.filter(({ key }) => !freshKeys.has(key))];
}

/** Puts each request between the files by its date. Both lists have the newest first. */
export function addRequests(entries: Entry[], requests: RequestItem[]) {
  const all = [...entries];
  for (const request of requests) {
    const place = all.findIndex(({ file }) => file && file.createdAt < request.createdAt);
    all.splice(place === -1 ? all.length : place, 0, makeRequestEntry(request));
  }
  return all;
}

export function countSent({ wants }: RequestItem) {
  return wants.filter(({ file }) => file).length;
}

/** Such as `Waiting for 2` or `All sent`. */
export function describeRequest(request: RequestItem, now: number) {
  const missing = request.wants.length - countSent(request);
  if (!missing) return 'All sent';
  const isClosed = request.endsAt !== null && Date.parse(request.endsAt) <= now;
  return isClosed ? 'Closed' : `Waiting for ${missing}`;
}

/** What a row says about a file, such as `Opened today` for a secret that is gone. */
export function describeFile(file: FileItem, now: number) {
  return file.closedAt ? `Opened ${formatDay(file.closedAt)}` : describeLeft(file, now);
}

/** Such as `1 open left` or `7 days left`, or nothing for a file that stays. */
export function describeLeft(
  { openLimit, opens, endsAt }: Pick<FileItem, 'openLimit' | 'opens' | 'endsAt'>,
  now: number
) {
  if (openLimit !== null) {
    const left = openLimit - opens;
    return `${left} ${left === 1 ? 'open' : 'opens'} left`;
  }
  return endsAt ? `${formatTimeLeft(Date.parse(endsAt) - now)} left` : '';
}
