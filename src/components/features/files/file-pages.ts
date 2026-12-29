import type { InfiniteData } from '@tanstack/react-query';

import type { FileItem, FilePage } from '@/lib/contract';

export type FileFilter = { folder: string | null; word: string };

export type FilePages = InfiniteData<FilePage, string | null>;

function isInFolder(file: FileItem, { folder }: FileFilter) {
  return folder === null || file.folderId === folder;
}

export function isInFilter(file: FileItem, filter: FileFilter) {
  return isInFolder(file, filter) && file.name.toLowerCase().includes(filter.word.toLowerCase());
}

type Ending = Pick<FileItem, 'kind' | 'openLimit' | 'opens' | 'endsAt'>;

/** Its time is over or its opens are used up, so the server deletes it. A secret stays, to say when it was opened. */
export function hasEnded({ kind, endsAt, openLimit, opens }: Ending, now: number) {
  const isUsedUp = kind === 'file' && openLimit !== null && opens >= openLimit;
  return isUsedUp || (endsAt !== null && Date.parse(endsAt) <= now);
}

export function mapFiles(pages: FilePages, change: (files: FileItem[]) => FileItem[]): FilePages {
  return { ...pages, pages: pages.pages.map((page) => ({ ...page, files: change(page.files) })) };
}

/** Newest first. */
function insert(pages: FilePages, file: FileItem): FilePages {
  const at = pages.pages.findIndex((page) => page.files.some((other) => other.createdAt <= file.createdAt));
  const hasMore = pages.pages.at(-1)?.next != null;
  // It belongs in a page that is not loaded yet.
  if (at === -1 && hasMore) return pages;
  const page = at === -1 ? pages.pages.length - 1 : at;
  return {
    ...pages,
    pages: pages.pages.map((old, index) => {
      if (index !== page) return old;
      const before = old.files.filter((other) => other.createdAt > file.createdAt);
      return { ...old, files: [...before, file, ...old.files.slice(before.length)] };
    })
  };
}

/** Puts a new or changed file where it belongs in a loaded list. `oldId` is the file it took the place of. */
export function placeFile(pages: FilePages, filter: FileFilter, file: FileItem, oldId = file.id): FilePages {
  const isListed = pages.pages.some((page) => page.files.some(({ id }) => id === oldId));
  if (!isListed) return isInFilter(file, filter) ? insert(pages, file) : pages;
  // A file with a new name stays, so it doesn't vanish under the pointer.
  if (!isInFolder(file, filter)) return mapFiles(pages, (files) => files.filter(({ id }) => id !== oldId));
  return mapFiles(pages, (files) => files.map((other) => (other.id === oldId ? file : other)));
}
