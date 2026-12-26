'use client';

import { queryOptions, useQuery } from '@tanstack/react-query';

import { callApi } from '@/lib/api';
import type { Folder } from '@/lib/contract';

export const foldersQuery = queryOptions({
  queryKey: ['folders'],
  queryFn: () => callApi<Folder[]>('GET', '/folders')
});

export function useFolders() {
  return useQuery(foldersQuery);
}
