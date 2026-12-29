import type { QueryClient } from '@tanstack/react-query';

import { dropFile, findFile, reloadFiles, showFile } from '@/hooks/use-files';
import { ApiError, callApi } from '@/lib/api';
import type { ChangeFileInput, FileItem, Guest } from '@/lib/contract';
import { endOf } from '@/lib/lifetime';

type FileChange = {
  id: string;
  /** What the file looks like until the answer comes. */
  preview: Partial<FileItem>;
  send: () => Promise<FileItem>;
};

/** Shows a change at once, and takes it back when it is refused. Changes to one file wait for each other. */
function makeChange(client: QueryClient, { id, preview, send }: FileChange) {
  const before = findFile(client, id);
  if (before) showFile(client, { ...before, ...preview });

  const mutationKey = ['change-file', id];
  const change = client.getMutationCache().build(client, {
    mutationKey,
    scope: { id: mutationKey.join('-') },
    mutationFn: send,
    onSuccess(file: FileItem) {
      // A later change is already on the screen, and its own answer follows.
      if (client.isMutating({ mutationKey }) === 1) showFile(client, file);
    },
    onError(error) {
      if (error instanceof ApiError && error.code === 'not_found' && !('folderId' in preview)) {
        // A secret that was just opened keeps its row.
        return before?.kind === 'secret' ? void reloadFiles(client) : dropFile(client, id);
      }
      const now = findFile(client, id);
      if (!before || !now) return;
      const undone = Object.keys(preview).map((key) => [key, before[key as keyof FileItem]]);
      showFile(client, { ...now, ...Object.fromEntries(undone) });
    }
  });
  return change.execute(undefined);
}

export function changeFile(client: QueryClient, id: string, input: ChangeFileInput) {
  const preview: Partial<FileItem> = { ...input };
  if (input.lifetime) preview.endsAt = endOf(input.lifetime)?.toISOString() ?? null;
  // A new limit counts from now.
  if (input.openLimit !== undefined) preview.opens = 0;
  return makeChange(client, { id, preview, send: () => callApi('PATCH', `/files/${id}`, input) });
}

export function inviteGuest(client: QueryClient, id: string, value: string) {
  return makeChange(client, { id, preview: {}, send: () => callApi('POST', `/files/${id}/guests`, { value }) });
}

export function removeGuest(client: QueryClient, { id, guests }: FileItem, { value }: Guest) {
  return makeChange(client, {
    id,
    preview: { guests: guests.filter((guest) => guest.value !== value) },
    send: () => callApi('DELETE', `/files/${id}/guests/${encodeURIComponent(value)}`)
  });
}
