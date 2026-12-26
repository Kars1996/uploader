'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { useDebounced } from '@/hooks/use-debounced';
import { useFiles, usePickedFile } from '@/hooks/use-files';
import { useFolders } from '@/hooks/use-folders';
import { useNow } from '@/hooks/use-now';
import { useRemembered } from '@/hooks/use-remembered';
import type { FileItem } from '@/lib/contract';

import { DropOverlay } from './drop-overlay';
import { FileList } from './file-list';
import { hasEnded } from './file-pages';
import { FilePanel } from './file-panel';
import { useFilesSession, useHeldDeletes, useUploads } from './files-provider';
import { FindBar } from './find-bar';
import { FolderChips } from './folder-chips';
import { listEntries, makeFileEntry } from './list-entries';
import { moveFile } from './move-file';
import { NEW_UPLOADS_COOKIE, readNewUploads, VIEW_COOKIE, writeNewUploads, type View } from './new-upload-settings';
import { SidePanel } from './side-panel';
import { UploadBar } from './upload-bar';
import { UploadPanel } from './upload-panel';
import { usePhonePanel } from './use-phone-panel';

const TYPING_MS = 250;
const CLOCK_MS = 10_000;
const NO_FILES: FileItem[] = [];

type FilesScreenProps = { initialView: View; initialNewUploads: string };

export function FilesScreen({ initialView, initialNewUploads }: FilesScreenProps) {
  const client = useQueryClient();
  const { startUploads, keyOf, deleteFile } = useFilesSession();
  const uploads = useUploads();
  const held = useHeldDeletes();
  const now = useNow(CLOCK_MS);

  const [view, setView] = useRemembered(VIEW_COOKIE, initialView);
  const [newUploads, setNewUploads] = useRemembered(NEW_UPLOADS_COOKIE, initialNewUploads);
  const settings = useMemo(() => readNewUploads(newUploads), [newUploads]);
  const [folder, setFolder] = useState<string | null>(null);
  const [word, setWord] = useState('');
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const panel = usePhonePanel();
  const { open: openPanel } = panel;

  const allFolders = useFolders().data;
  const folders = useMemo(() => allFolders?.filter(({ id }) => !held.includes(id)), [allFolders, held]);
  const wantedWord = useDebounced(word.trim(), TYPING_MS);
  const list = useFiles({ folder, word: wantedWord });

  const isHere = useCallback((file: FileItem) => !held.includes(file.id) && !hasEnded(file, now), [held, now]);
  const files = useMemo(
    () => list.data?.pages.flatMap((page) => page.files).filter(isHere) ?? NO_FILES,
    [list.data, isHere]
  );
  const shownUploads = uploads.filter(
    ({ status, folderId, name }) =>
      status === 'done' ||
      ((folder === null || folderId === folder) && name.toLowerCase().includes(wantedWord.toLowerCase()))
  );
  const entries = listEntries(files, shownUploads, keyOf);

  // The picked file can be in another folder than the one on the screen.
  const { pickedFile, keepPicked } = usePickedFile();
  const pickedUpload = uploads.find(({ id, status }) => id === pickedKey && status !== 'done');
  const others = [
    ...(pickedUpload ? [{ key: pickedUpload.id, file: null, upload: pickedUpload }] : []),
    ...(pickedFile && isHere(pickedFile) ? [makeFileEntry(pickedFile, uploads, keyOf)] : [])
  ];
  const picked = [...entries, ...others].find(({ key }) => key === pickedKey);
  const listedFile = picked?.file;

  if (pickedKey === null && entries[0]) setPickedKey(entries[0].key);

  useEffect(() => {
    if (listedFile) keepPicked(listedFile);
  }, [listedFile, keepPicked]);

  const pick = useCallback(
    (key: string) => {
      setPickedKey(key);
      openPanel();
    },
    [openPanel]
  );

  const upload = useCallback(
    (added: File[]) => {
      if (!added.length) return;
      setWord('');
      setPickedKey(startUploads(added, folder, settings));
    },
    [startUploads, folder, settings]
  );

  function remove(file: FileItem) {
    const key = keyOf(file.id);
    if (key === pickedKey) {
      const place = entries.findIndex((entry) => entry.key === key);
      setPickedKey((entries[place + 1] ?? entries[place - 1])?.key ?? null);
      panel.close();
    }
    deleteFile(file);
  }

  const isLoading = list.isPending || (list.isPlaceholderData && !entries.length);
  const emptySays = wantedWord ? 'Nothing found.' : folder ? 'Nothing here.' : 'No files yet.';

  return (
    <main className='stack:grid-cols-[minmax(0,1fr)_380px] stack:h-[calc(100dvh-92px)] stack:min-h-160 stack:gap-5 stack:px-12 stack:pt-3.5 stack:pb-10 roomy:grid-cols-[minmax(0,1fr)_440px] roomy:gap-7 grid grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] px-4 pb-27.5 md:px-12'>
      <h1 className='sr-only'>Files</h1>
      <section inert={panel.isOpen} className='flex min-h-0 min-w-0 flex-col gap-3'>
        <UploadBar settings={settings} onChange={(next) => setNewUploads(writeNewUploads(next))} onPick={upload} />
        <FindBar word={word} onType={setWord} view={view} onView={setView} />
        <FolderChips
          folders={folders ?? null}
          picked={folder}
          onPick={setFolder}
          onDropFile={(fileId, target) => void moveFile(client, fileId, target)}
        />
        <FileList
          listKey={`${folder} ${wantedWord}`}
          entries={entries}
          view={view}
          pickedKey={pickedKey}
          folders={folders ?? []}
          now={now}
          emptySays={emptySays}
          isLoading={isLoading}
          pageCount={list.data?.pages.length ?? 0}
          problem={list.error}
          hasMore={list.hasNextPage && !list.isPlaceholderData}
          onMore={() => {
            if (!list.isFetchingNextPage) void list.fetchNextPage();
          }}
          onRetry={() => void (list.isFetchNextPageError ? list.fetchNextPage() : list.refetch())}
          onPick={pick}
          onDelete={remove}
        />
      </section>
      <SidePanel label={picked?.file?.name ?? picked?.upload?.name ?? 'File'} panel={panel} backLabel='Back to files'>
        {picked?.file && <FilePanel key={picked.key} file={picked.file} replacing={picked.upload} onDelete={remove} />}
        {picked?.upload && !picked.file && <UploadPanel upload={picked.upload} />}
        {!picked && entries.length > 0 && <p className='text-dim m-auto'>Pick a file</p>}
      </SidePanel>
      <DropOverlay settings={settings} onDrop={upload} />
    </main>
  );
}
