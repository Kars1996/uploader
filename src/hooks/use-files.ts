'use client';

import { useCallback } from 'react';

import { skipToken, useInfiniteQuery, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import {
  isInFilter,
  mapFiles,
  placeFile,
  type FileFilter,
  type FilePages
} from '@/components/features/files/file-pages';
import { callApi } from '@/lib/api';
import type { FileItem, FilePage } from '@/lib/contract';

const LISTS = ['files'];
const PICKED = ['picked-file'];

function filesKey(filter: FileFilter) {
  return [...LISTS, filter] as const;
}

export function useFiles(filter: FileFilter) {
  const client = useQueryClient();

  return useInfiniteQuery({
    queryKey: filesKey(filter),
    queryFn({ pageParam }) {
      const search = new URLSearchParams();
      if (filter.folder) search.set('folder', filter.folder);
      if (filter.word) search.set('word', filter.word);
      if (pageParam) search.set('after', pageParam);
      return callApi<FilePage>('GET', `/files?${search}`);
    },
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.next,
    // Until the answer comes, the files that are already here and fit.
    placeholderData() {
      const all = client.getQueryData<FilePages>(filesKey({ folder: null, word: '' }));
      return all && mapFiles(all, (files) => files.filter((file) => isInFilter(file, filter)));
    }
  });
}

function getLists(client: QueryClient) {
  return client
    .getQueriesData<FilePages>({ queryKey: LISTS })
    .flatMap(([key, pages]) => (pages ? [{ key, pages }] : []));
}

function filterOf(key: readonly unknown[]) {
  return key[LISTS.length] as FileFilter;
}

/** Shows a new or changed file in every loaded list. `oldId` is the file it took the place of. */
export function showFile(client: QueryClient, file: FileItem, oldId = file.id) {
  for (const { key, pages } of getLists(client)) {
    client.setQueryData(key, placeFile(pages, filterOf(key), file, oldId));
  }
  if (client.getQueryData<FileItem>(PICKED)?.id === oldId) client.setQueryData(PICKED, file);
}

/** Takes a deleted file off the screen. */
export function dropFile(client: QueryClient, id: string) {
  for (const { key, pages } of getLists(client)) {
    client.setQueryData(
      key,
      mapFiles(pages, (files) => files.filter((file) => file.id !== id))
    );
  }
  if (client.getQueryData<FileItem>(PICKED)?.id === id) client.setQueryData(PICKED, null);
}

export function reloadFiles(client: QueryClient) {
  return client.invalidateQueries({ queryKey: LISTS });
}

/** Finds a file as it is now, after changes that were made a moment ago. */
export function findFile(client: QueryClient, id: string) {
  const picked = client.getQueryData<FileItem>(PICKED);
  if (picked?.id === id) return picked;
  return getLists(client)
    .flatMap(({ pages }) => pages.pages.flatMap((page) => page.files))
    .find((file) => file.id === id);
}

/** The last picked file. It stays known when the list shows another folder. */
export function usePickedFile() {
  const client = useQueryClient();
  const { data } = useQuery<FileItem | null>({
    queryKey: PICKED,
    queryFn: skipToken,
    staleTime: Infinity,
    gcTime: Infinity
  });
  const keepPicked = useCallback((file: FileItem) => void client.setQueryData(PICKED, file), [client]);
  return { pickedFile: data ?? null, keepPicked };
}
