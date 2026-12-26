'use client';

import { queryOptions, useQuery } from '@tanstack/react-query';

import { useInstantChange } from '@/hooks/use-instant-change';
import { callApi } from '@/lib/api';
import type { ChangeLimitsInput, Limits } from '@/lib/contract';

const limitsQuery = queryOptions({
  queryKey: ['limits'],
  queryFn: () => callApi<Limits>('GET', '/admin/limits')
});

export function useLimits() {
  return useQuery(limitsQuery);
}

export function useChangeLimits() {
  return useInstantChange<Limits, ChangeLimitsInput>({
    queryKey: limitsQuery.queryKey,
    send: (change) => callApi('PATCH', '/admin/limits', change),
    apply: (limits, change) => ({ ...limits, ...change })
  });
}
