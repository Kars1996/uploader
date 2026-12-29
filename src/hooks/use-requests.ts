'use client';

import { useQuery, type QueryClient } from '@tanstack/react-query';

import { callApi } from '@/lib/api';
import type { ChangeRequestInput, RequestItem } from '@/lib/contract';
import { endOf } from '@/lib/lifetime';

import { useInstantChange } from './use-instant-change';

const REQUESTS = ['requests'];

export function useRequests() {
  return useQuery({ queryKey: REQUESTS, queryFn: () => callApi<RequestItem[]>('GET', '/requests') });
}

type RequestChange = { id: string; change: ChangeRequestInput };

export function useChangeRequest() {
  return useInstantChange<RequestItem[], RequestChange>({
    queryKey: REQUESTS,
    send: ({ id, change }) => callApi('PATCH', `/requests/${id}`, change),
    apply: (requests, { id, change }) =>
      requests.map((request) => {
        if (request.id !== id) return request;
        const endsAt = change.lifetime ? (endOf(change.lifetime)?.toISOString() ?? null) : request.endsAt;
        return { ...request, ...change, endsAt };
      })
  });
}

export function showNewRequest(client: QueryClient, request: RequestItem) {
  client.setQueryData<RequestItem[]>(REQUESTS, (requests) => requests && [request, ...requests]);
}

/** Takes a deleted request off the screen. */
export function dropRequest(client: QueryClient, id: string) {
  client.setQueryData<RequestItem[]>(REQUESTS, (requests) => requests?.filter((request) => request.id !== id));
}
