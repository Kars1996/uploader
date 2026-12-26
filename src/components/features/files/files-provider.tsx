'use client';

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';

import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';

import { isActive, type Upload } from '@/lib/uploads/queue';

import { createFilesSession, HELD_DELETES, type FilesSession } from './files-session';

const SessionContext = createContext<FilesSession | null>(null);
const NO_UPLOADS: Upload[] = [];
const NONE_HELD: string[] = [];

export function FilesProvider({ children }: { children: React.ReactNode }) {
  const client = useQueryClient();
  const [session] = useState(() => createFilesSession(client));

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (session.queue.getUploads().some(isActive)) event.preventDefault();
    }
    // A phone can close a page in the background without another event.
    function sendWhenHidden() {
      if (document.visibilityState === 'hidden') session.sendHeldDeletes();
    }
    addEventListener('beforeunload', warn);
    addEventListener('pagehide', session.sendHeldDeletes);
    document.addEventListener('visibilitychange', sendWhenHidden);
    return () => {
      removeEventListener('beforeunload', warn);
      removeEventListener('pagehide', session.sendHeldDeletes);
      document.removeEventListener('visibilitychange', sendWhenHidden);
      session.sendHeldDeletes();
    };
  }, [session]);

  return <SessionContext value={session}>{children}</SessionContext>;
}

export function useFilesSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('This needs the FilesProvider around it.');
  return session;
}

export function useUploads() {
  const { queue } = useFilesSession();
  return useSyncExternalStore(queue.subscribe, queue.getUploads, () => NO_UPLOADS);
}

/** The ids of files and folders that are being deleted, and can still come back with Undo. */
export function useHeldDeletes() {
  return useQuery<string[]>({ queryKey: HELD_DELETES, queryFn: skipToken, gcTime: Infinity }).data ?? NONE_HELD;
}
