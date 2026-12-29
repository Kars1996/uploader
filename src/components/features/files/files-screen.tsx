'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { useDebounced } from '@/hooks/use-debounced';
import { useFiles, usePickedFile } from '@/hooks/use-files';
import { useFolders } from '@/hooks/use-folders';
import { useNow } from '@/hooks/use-now';
import { useRemembered } from '@/hooks/use-remembered';
import { useRequests } from '@/hooks/use-requests';
import type { FileItem, RequestItem } from '@/lib/contract';
import type { UploadSettings } from '@/lib/uploads/jobs';

import { ComposeRequest, EMPTY_REQUEST, namedWants } from './compose-request';
import { ComposeSecret, EMPTY_SECRET } from './compose-secret';
import { DropOverlay } from './drop-overlay';
import { FileList } from './file-list';
import { hasEnded } from './file-pages';
import { FilePanel } from './file-panel';
import { useFilesSession, useHeldDeletes, useUploads } from './files-provider';
import { FindBar } from './find-bar';
import { FolderChips } from './folder-chips';
import { addRequests, listEntries, makeFileEntry, makeRequestEntry, makeUploadEntry } from './list-entries';
import { moveFile } from './move-file';
import { NEW_UPLOADS_COOKIE, readNewUploads, VIEW_COOKIE, writeNewUploads, type View } from './new-upload-settings';
import { RequestPanel } from './request-panel';
import { SecretPanel } from './secret-panel';
import { SidePanel } from './side-panel';
import { UploadBar, type Composing } from './upload-bar';
import { UploadPanel } from './upload-panel';
import { usePhonePanel } from './use-phone-panel';

const TYPING_MS = 250;
const CLOCK_MS = 10_000;
const NO_FILES: FileItem[] = [];
const NO_REQUESTS: RequestItem[] = [];
const COMPOSE_TITLES: Record<Composing, string> = { secret: 'New secret', request: 'Ask for files' };

type FilesScreenProps = { initialView: View; initialNewUploads: string };

export function FilesScreen({ initialView, initialNewUploads }: FilesScreenProps) {
  const client = useQueryClient();
  const { startUploads, keyOf, deleteFile, makeRequest, deleteRequest } = useFilesSession();
  const uploads = useUploads();
  const held = useHeldDeletes();
  const now = useNow(CLOCK_MS);

  const [view, setView] = useRemembered(VIEW_COOKIE, initialView);
  const [newUploads, setNewUploads] = useRemembered(NEW_UPLOADS_COOKIE, initialNewUploads);
  const settings = useMemo(() => readNewUploads(newUploads), [newUploads]);
  const [folder, setFolder] = useState<string | null>(null);
  const [word, setWord] = useState('');
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const [composing, setComposing] = useState<Composing | null>(null);
  const [secretDraft, setSecretDraft] = useState(EMPTY_SECRET);
  const [requestDraft, setRequestDraft] = useState(EMPTY_REQUEST);
  const [isMaking, setIsMaking] = useState(false);
  const panel = usePhonePanel();
  const { open: openPanel } = panel;

  const allFolders = useFolders().data;
  const folders = useMemo(() => allFolders?.filter(({ id }) => !held.includes(id)), [allFolders, held]);
  const wantedWord = useDebounced(word.trim(), TYPING_MS);
  const list = useFiles({ folder, word: wantedWord });
  const { data: requests = NO_REQUESTS, error: requestsError, refetch: reloadRequests } = useRequests();

  const isHere = useCallback((file: FileItem) => !held.includes(file.id) && !hasEnded(file, now), [held, now]);
  const files = useMemo(
    () => list.data?.pages.flatMap((page) => page.files).filter(isHere) ?? NO_FILES,
    [list.data, isHere]
  );
  const isWanted = useCallback((name: string) => name.toLowerCase().includes(wantedWord.toLowerCase()), [wantedWord]);
  const shownUploads = uploads.filter(
    ({ status, folderId, name }) => status === 'done' || ((folder === null || folderId === folder) && isWanted(name))
  );
  // Requests are in no folder. An older one waits for the page of files that it stands between.
  const oldest = list.hasNextPage ? (files.at(-1)?.createdAt ?? '') : '';
  const shownRequests = requests.filter(
    ({ id, name, createdAt }) => folder === null && !held.includes(id) && isWanted(name) && createdAt > oldest
  );
  const isLoading = list.isPending;
  const entries = addRequests(listEntries(files, shownUploads, keyOf), isLoading ? [] : shownRequests);

  // The picked file can be in another folder than the one on the screen.
  const { pickedFile, keepPicked } = usePickedFile();
  const pickedUpload = uploads.find(({ id, status }) => id === pickedKey && status !== 'done');
  const others = [
    ...(pickedUpload ? [makeUploadEntry(pickedUpload)] : []),
    ...(pickedFile && isHere(pickedFile) ? [makeFileEntry(pickedFile, uploads, keyOf)] : []),
    ...requests.filter(({ id }) => !held.includes(id)).map(makeRequestEntry)
  ];
  const picked = [...entries, ...others].find(({ key }) => key === pickedKey);
  const listedFile = picked?.file;

  if (pickedKey === null && entries[0]) setPickedKey(entries[0].key);

  useEffect(() => {
    if (listedFile) keepPicked(listedFile);
  }, [listedFile, keepPicked]);

  const pick = useCallback(
    (key: string) => {
      setComposing(null);
      setPickedKey(key);
      openPanel();
    },
    [openPanel]
  );

  function compose(what: Composing) {
    setComposing(what);
    openPanel();
  }

  const start = useCallback(
    (added: File[], uploadSettings: UploadSettings) => {
      setWord('');
      setComposing(null);
      setPickedKey(startUploads(added, folder, uploadSettings));
    },
    [startUploads, folder]
  );

  const upload = useCallback(
    (added: File[]) => {
      if (added.length) start(added, { ...settings, kind: 'file', openLimit: null });
    },
    [start, settings]
  );

  function makeSecret() {
    const { text, name, lifetime, openLimit } = secretDraft;
    const file = new File([text], name.trim() || 'Secret', { type: 'text/plain' });
    start([file], { kind: 'secret', lifetime, openLimit, audience: 'anyone', encrypted: true });
    setSecretDraft(EMPTY_SECRET);
  }

  async function sendRequest() {
    setIsMaking(true);
    try {
      const { name, lifetime } = requestDraft;
      const { id } = await makeRequest({ name: name.trim() || 'Files', lifetime, wants: namedWants(requestDraft) });
      setFolder(null);
      setWord('');
      setComposing(null);
      setPickedKey(id);
      setRequestDraft(EMPTY_REQUEST);
    } catch (error) {
      toast((error as Error).message);
    }
    setIsMaking(false);
  }

  /** Picks the row next to one that goes away. */
  function leave(key: string) {
    if (key !== pickedKey) return;
    const place = entries.findIndex((entry) => entry.key === key);
    setPickedKey((entries[place + 1] ?? entries[place - 1])?.key ?? null);
    panel.close();
  }

  function remove(file: FileItem) {
    leave(keyOf(file.id));
    deleteFile(file);
  }

  function removeRequest(request: RequestItem) {
    leave(request.id);
    deleteRequest(request);
  }

  function renderPanel() {
    if (composing === 'secret') {
      return <ComposeSecret draft={secretDraft} onChange={setSecretDraft} onMake={makeSecret} />;
    }
    if (composing === 'request') {
      return (
        <ComposeRequest
          draft={requestDraft}
          isMaking={isMaking}
          onChange={setRequestDraft}
          onMake={() => void sendRequest()}
        />
      );
    }
    if (!picked) return entries.length > 0 && <p className='text-dim m-auto'>Pick a file</p>;
    const { key, file, upload: replacing, request } = picked;
    if (request) return <RequestPanel key={key} request={request} onDelete={removeRequest} />;
    if (file?.kind === 'secret') return <SecretPanel key={key} file={file} onDelete={remove} />;
    if (file) return <FilePanel key={key} file={file} replacing={replacing} onDelete={remove} />;
    return replacing && <UploadPanel upload={replacing} />;
  }

  const pickedName = (picked?.request ?? picked?.file ?? picked?.upload)?.name ?? 'File';
  const emptySays = wantedWord
    ? 'Nothing found.'
    : folder
      ? 'Nothing here.'
      : 'No files yet. Drop one anywhere to upload it.';

  return (
    <main className='stack:grid-cols-[minmax(0,1fr)_380px] stack:h-[calc(100dvh-92px)] stack:min-h-160 stack:gap-5 stack:px-12 stack:pt-3.5 stack:pb-10 roomy:grid-cols-[minmax(0,1fr)_440px] roomy:gap-7 grid grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] px-4 pb-27.5 md:px-12'>
      <h1 className='sr-only'>Files</h1>
      <section inert={panel.isOpen} className='flex min-h-0 min-w-0 flex-col gap-3'>
        <UploadBar
          settings={settings}
          onChange={(next) => setNewUploads(writeNewUploads(next))}
          onPick={upload}
          onCompose={compose}
        />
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
          pickedKey={composing ? null : pickedKey}
          folders={folders ?? []}
          now={now}
          emptySays={emptySays}
          isLoading={isLoading || (list.isPlaceholderData && !entries.length)}
          pageCount={list.data?.pages.length ?? 0}
          problem={list.error ?? requestsError}
          hasMore={list.hasNextPage && !list.isPlaceholderData}
          onMore={() => {
            if (!list.isFetchingNextPage) void list.fetchNextPage();
          }}
          onRetry={() => {
            if (requestsError) void reloadRequests();
            if (list.error) void (list.isFetchNextPageError ? list.fetchNextPage() : list.refetch());
          }}
          onPick={pick}
          onDelete={remove}
          onDeleteRequest={removeRequest}
        />
      </section>
      <SidePanel label={composing ? COMPOSE_TITLES[composing] : pickedName} panel={panel} backLabel='Back to files'>
        {renderPanel()}
      </SidePanel>
      <DropOverlay settings={settings} onDrop={upload} />
    </main>
  );
}
