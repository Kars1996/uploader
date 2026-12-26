'use client';

import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { toast } from 'sonner';

type InstantChange<Data, Change> = {
  /** The query that shows the data. */
  queryKey: QueryKey;
  /** Answers with the data as it is after the change. */
  send: (change: Change) => Promise<Data>;
  /** The data as it will be. */
  apply: (data: Data, change: Change) => Data;
};

/** Shows a change at once, and takes it back when it is refused. */
export function useInstantChange<Data, Change>({ queryKey, send, apply }: InstantChange<Data, Change>) {
  const client = useQueryClient();
  const mutationKey = ['change', ...queryKey];

  return useMutation({
    mutationKey,
    scope: { id: mutationKey.join(' ') },
    mutationFn: send,
    async onMutate(change) {
      await client.cancelQueries({ queryKey });
      client.setQueryData<Data>(queryKey, (data) => data && apply(data, change));
    },
    onSuccess(data) {
      // A later change is already on the screen, and its own answer follows.
      if (client.isMutating({ mutationKey }) === 1) client.setQueryData<Data>(queryKey, data);
    },
    onError(error) {
      toast(error.message);
      void client.invalidateQueries({ queryKey });
    }
  });
}
