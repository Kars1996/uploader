import { toast } from 'sonner';
import type { QueryClient } from '@tanstack/react-query';

import { findFile } from '@/hooks/use-files';
import type { Folder } from '@/lib/contract';

import { changeFile } from './change-file';

/** Puts a file in a folder, or takes it out of its folder. */
export async function moveFile(client: QueryClient, fileId: string, folder: Folder | null) {
  const folderId = folder?.id ?? null;
  if (findFile(client, fileId)?.folderId === folderId) return;
  try {
    const change = changeFile(client, fileId, { folderId });
    toast(folder ? `Moved to ${folder.name}` : 'Taken out of the folder');
    await change;
  } catch (error) {
    toast((error as Error).message);
  }
}
