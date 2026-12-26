'use client';

import { queryOptions, useQuery } from '@tanstack/react-query';

import { callApi } from '@/lib/api';
import type { SettingsAnswer } from '@/lib/contract';

export const settingsQuery = queryOptions({
  queryKey: ['settings'],
  queryFn: () => callApi<SettingsAnswer>('GET', '/settings')
});

export function useSettings() {
  return useQuery(settingsQuery);
}
