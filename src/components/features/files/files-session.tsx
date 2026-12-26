import { toast } from 'sonner';
import type { QueryClient } from '@tanstack/react-query';

import { dropFile, showFile } from '@/hooks/use-files';
import { settingsQuery } from '@/hooks/use-settings';
import { ApiError, readAnswer } from '@/lib/api';
import type { FileItem } from '@/lib/contract';
import { copyText } from '@/lib/copy';
import { createFileJob, createReplaceJob, type NewUploadSettings } from '@/lib/uploads/jobs';
import { createUploadQueue } from '@/lib/uploads/queue';
import { forgetKey } from '@/lib/uploads/saved-keys';

import { fullLink } from './links';
import { NamedMessage } from './named-message';

const FILES_AT_ONCE = 3;
const UNDO_MS = 6000;

export const HELD_DELETES = ['held-deletes'];

export async function copyLink(file: FileItem) {
  const isCopied = await copyText(fullLink(file));
  toast(isCopied ? 'Link copied' : "The link wasn't copied. Select it and copy it yourself.");
  return isCopied;
}

function countFiles(count: number) {
  return `${count} ${count === 1 ? 'file' : 'files'}`;
}

type HeldDelete = {
  /** It is in `useHeldDeletes()` until it is gone, so a list can hide it. */
  id: string;
  message: React.ReactNode;
  /** Where the DELETE request goes, after `/api`. */
  path: string;
  onDeleted: () => void;
};

/** Uploads and deletes that go on while someone looks at another tab of the app. */
export function createFilesSession(client: QueryClient) {
  const queue = createUploadQueue(FILES_AT_ONCE);
  const held = new Map<string, () => void>();
  const hidden = new Set<string>();
  const keys = new Map<string, string>();
  const thumbs = new Map<string, string>();
  let uploadCount = 0;

  /** What a file is called on the screen. It stays the same when an upload becomes a file, or the file is replaced. */
  function keyOf(fileId: string) {
    return keys.get(fileId) ?? fileId;
  }

  /** The picture made in this browser first, so it doesn't blink when the server has one too. */
  function thumbOf({ id, thumb }: FileItem) {
    return thumbs.get(id) ?? thumb;
  }

  function nextUploadId() {
    uploadCount += 1;
    return `upload-${uploadCount}`;
  }

  function finish(uploadId: string, file: FileItem, key: string, oldId?: string) {
    const thumb = queue.getUploads().find(({ id }) => id === uploadId)?.thumb;
    if (thumb) thumbs.set(file.id, thumb);
    keys.set(file.id, key);
    showFile(client, file, oldId);
  }

  function readSettings() {
    return client.ensureQueryData(settingsQuery).catch(() => null);
  }

  async function tellFinished(file: FileItem) {
    const settings = await readSettings();
    if (settings?.copyLink && (await copyText(fullLink(file)))) return toast('Link copied');
    toast(<NamedMessage name={file.name} says='uploaded' />, {
      duration: 6000,
      action: { label: 'Copy link', onClick: () => void copyLink(file) }
    });
  }

  function startUploads(picked: File[], folderId: string | null, settings: NewUploadSettings) {
    const added = picked.map((file) => {
      const id = nextUploadId();
      const { name, type, size } = file;
      return {
        upload: { id, name, type, size, folderId, encrypted: settings.encrypted, replaces: null },
        job: createFileJob({
          picked: file,
          folderId,
          settings,
          shouldRemoveLocation: async () => (await readSettings())?.removeLocation ?? true,
          onFinished: (finished) => finish(id, finished, id)
        })
      };
    });
    const ids = added.map(({ upload }) => upload.id);
    void tellResults(ids, queue.add(added));
    return ids[0] ?? null;
  }

  async function tellResults(ids: string[], results: Promise<FileItem | null>[]) {
    const finished = (await Promise.all(results)).filter((file) => file !== null);
    const failed = queue.getUploads().filter(({ id, status }) => status === 'failed' && ids.includes(id));
    if (ids.length === 1) {
      if (finished[0]) return tellFinished(finished[0]);
      if (failed[0]) toast(<NamedMessage name={failed[0].name} says='was not uploaded' />);
      return;
    }
    const says = [
      finished.length && `${countFiles(finished.length)} uploaded`,
      failed.length && `${countFiles(failed.length)} failed`
    ].filter(Boolean);
    if (says.length) toast(says.join(', '));
  }

  async function turnEncryption(file: FileItem) {
    const id = nextUploadId();
    const { name, type, size, folderId, encrypted } = file;
    const job = createReplaceJob(file, (changed) => {
      finish(id, changed, keyOf(file.id), file.id);
      forgetKey(file.id);
    });
    const [result] = queue.add([
      { upload: { id, name, type, size, folderId, encrypted: !encrypted, replaces: file.id }, job }
    ]);
    if (await result) {
      toast(encrypted ? 'Encryption is off. The link has changed' : 'Encrypted. The link has changed');
      return;
    }
    const failed = queue.getUploads().find((upload) => upload.id === id);
    if (failed?.problem) toast(failed.problem);
    queue.cancel(id);
  }

  function hide(id: string) {
    hidden.add(id);
    client.setQueryData(HELD_DELETES, [...hidden]);
  }

  function unhide(id: string) {
    hidden.delete(id);
    client.setQueryData(HELD_DELETES, [...hidden]);
  }

  /** Hides something, and deletes it when the message with Undo is gone. */
  function holdDelete({ id, message, path, onDeleted }: HeldDelete) {
    async function send() {
      if (!held.delete(id)) return;
      toast.dismiss(shown);
      try {
        await readAnswer(await fetch(`/api${path}`, { method: 'DELETE', keepalive: true }));
        onDeleted();
      } catch (error) {
        const isGone = error instanceof ApiError && error.code === 'not_found';
        if (isGone) onDeleted();
        else toast(error instanceof ApiError ? error.message : 'It was not deleted. Try again.');
      }
      unhide(id);
    }

    held.set(id, send);
    hide(id);
    const shown = toast(message, {
      duration: UNDO_MS,
      action: {
        label: 'Undo',
        onClick() {
          held.delete(id);
          unhide(id);
        }
      },
      onAutoClose: send,
      onDismiss: send
    });
  }

  function deleteFile(file: FileItem) {
    holdDelete({
      id: file.id,
      message: <NamedMessage name={file.name} says='deleted' />,
      path: `/files/${file.id}`,
      onDeleted() {
        dropFile(client, file.id);
        forgetKey(file.id);
      }
    });
  }

  return {
    queue,
    keyOf,
    thumbOf,
    startUploads,
    retryUpload: (id: string) => void tellResults([id], [queue.retry(id)]),
    cancelUpload: queue.cancel,
    turnEncryption,
    holdDelete,
    deleteFile,
    sendHeldDeletes() {
      for (const send of held.values()) send();
    }
  };
}

export type FilesSession = ReturnType<typeof createFilesSession>;
