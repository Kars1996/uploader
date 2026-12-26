import type { FileItem } from '@/lib/contract';
import { formatTimeLeft } from '@/lib/format';
import type { Upload } from '@/lib/uploads/queue';

/** One row: a file, an upload that is not a file yet, or a file with the upload that takes its place. */
export type Entry = { key: string; file: FileItem | null; upload: Upload | null };

export function makeFileEntry(file: FileItem, uploads: Upload[], keyOf: (fileId: string) => string): Entry {
  const upload = uploads.find(({ replaces, status }) => replaces === file.id && status !== 'done');
  return { key: keyOf(file.id), file, upload: upload ?? null };
}

/** New uploads come first, and stay in their place once they are files. Then nothing jumps. */
export function listEntries(files: FileItem[], uploads: Upload[], keyOf: (fileId: string) => string): Entry[] {
  const entries = files.map((file) => makeFileEntry(file, uploads, keyOf));
  const byKey = new Map(entries.map((entry) => [entry.key, entry]));
  const fresh = uploads
    .filter(({ replaces }) => !replaces)
    .flatMap((upload) => {
      if (upload.status !== 'done') return [{ key: upload.id, file: null, upload }];
      return byKey.get(upload.id) ?? [];
    });
  const freshKeys = new Set(fresh.map(({ key }) => key));
  return [...fresh, ...entries.filter(({ key }) => !freshKeys.has(key))];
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
