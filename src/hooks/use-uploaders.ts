'use client';

import { queryOptions, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { useInstantChange } from '@/hooks/use-instant-change';
import { callApi } from '@/lib/api';
import type { Uploader } from '@/lib/contract';

const uploadersQuery = queryOptions({
  queryKey: ['uploaders'],
  queryFn: () => callApi<Uploader[]>('GET', '/admin/uploaders')
});

export function useUploaders() {
  return useQuery(uploadersQuery);
}

export function useAddUploader() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (value: string) => callApi<Uploader[]>('POST', '/admin/uploaders', { value }),
    onSuccess: (uploaders) => client.setQueryData(uploadersQuery.queryKey, uploaders)
  });
}

type StorageChange = Pick<Uploader, 'id' | 'storageMb'>;

export function useLimitUploader() {
  return useInstantChange<Uploader[], StorageChange>({
    queryKey: uploadersQuery.queryKey,
    send: ({ id, storageMb }) => callApi('PATCH', `/admin/uploaders/${id}`, { storageMb }),
    apply: (uploaders, change) =>
      uploaders.map((uploader) => (uploader.id === change.id ? { ...uploader, ...change } : uploader))
  });
}

/** Takes a removed person off the screen. */
export function dropUploader(client: QueryClient, id: string) {
  client.setQueryData(uploadersQuery.queryKey, (uploaders) => uploaders?.filter((uploader) => uploader.id !== id));
}

/** Counts again how much each person keeps. */
export function recountUploaders(client: QueryClient) {
  return client.invalidateQueries({ queryKey: uploadersQuery.queryKey });
}
