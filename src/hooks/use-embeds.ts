'use client';

import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { callApi } from '@/lib/api';
import type { Embed, Embeds } from '@/lib/contract';

const embedsQuery = queryOptions({
  queryKey: ['embeds'],
  queryFn: () => callApi<Embeds>('GET', '/embeds')
});

export function useEmbeds() {
  return useQuery(embedsQuery);
}

type EmbedChange = {
  /** `null` is the embed for all files. */
  folderId: string | null;
  /** `null` makes a folder use the same as all files. */
  embed: Embed | null;
};

export function useChangeEmbed() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: ({ folderId, embed }: EmbedChange) =>
      embed ? callApi<Embeds>('PUT', '/embeds', { folderId, embed }) : callApi<Embeds>('DELETE', `/embeds/${folderId}`),
    onSuccess: (embeds) => client.setQueryData(embedsQuery.queryKey, embeds),
    onError: (error) => toast(error.message)
  });
}
