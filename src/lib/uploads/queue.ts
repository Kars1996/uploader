import type { Kind } from '@/constants';
import type { FileItem } from '@/lib/contract';

export type Upload = {
  id: string;
  kind: Kind;
  name: string;
  type: string;
  /** The size before it is encrypted. */
  size: number;
  folderId: string | null;
  encrypted: boolean;
  /** The file that this one takes the place of. */
  replaces: string | null;
  /** The address of a small picture, once it is known. */
  thumb: string | null;
  status: 'waiting' | 'sending' | 'failed' | 'done';
  /** From 0 to 1. */
  done: number;
  problem: string | null;
};

export type NewUpload = Omit<Upload, 'thumb' | 'status' | 'done' | 'problem'>;

export type Report = (change: Partial<Pick<Upload, 'done' | 'thumb'>>) => void;

export type Job = {
  /** Runs again after a failure. */
  run: (report: Report) => Promise<FileItem>;
  /** Gives `false` when it is too late to stop. */
  stop: () => boolean;
};

type Waiting = { job: Job; settle: (file: FileItem | null) => void };

export function isActive({ status }: Upload) {
  return status === 'waiting' || status === 'sending';
}

/** Runs a few uploads at a time, oldest first, and tells its listeners when one changes. */
export function createUploadQueue(limit: number) {
  const jobs = new Map<string, Waiting>();
  const listeners = new Set<() => void>();
  let uploads: Upload[] = [];

  function set(next: Upload[]) {
    uploads = next;
    for (const listener of listeners) listener();
  }

  function change(id: string, values: Partial<Upload>) {
    set(uploads.map((upload) => (upload.id === id ? { ...upload, ...values } : upload)));
  }

  function find(id: string) {
    return uploads.find((upload) => upload.id === id);
  }

  function startNext() {
    for (const id of jobs.keys()) {
      if (uploads.filter(({ status }) => status === 'sending').length >= limit) return;
      if (find(id)?.status === 'waiting') void start(id);
    }
  }

  async function start(id: string) {
    const { job, settle } = jobs.get(id)!;
    change(id, { status: 'sending' });
    try {
      const file = await job.run(({ done = 0, ...rest }) =>
        // A part that is sent again starts from its beginning. The bar waits for it.
        change(id, { ...rest, done: Math.max(done, find(id)?.done ?? 0) })
      );
      jobs.delete(id);
      change(id, { status: 'done', done: 1 });
      settle(file);
    } catch (error) {
      const wasCancelled = !find(id);
      if (!wasCancelled) {
        change(id, { status: 'failed', problem: error instanceof Error ? error.message : 'Try again.' });
        settle(null);
      }
    }
    startNext();
  }

  function wait(id: string, job: Job) {
    return new Promise<FileItem | null>((settle) => jobs.set(id, { job, settle }));
  }

  return {
    getUploads: () => uploads,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Each answer is the finished file, or `null` when it failed or was cancelled. */
    add(added: { upload: NewUpload; job: Job }[]) {
      const results = added.map(({ upload, job }) => wait(upload.id, job));
      const fresh = added.map(({ upload }): Upload => ({
        ...upload,
        thumb: null,
        status: 'waiting',
        done: 0,
        problem: null
      }));
      set([...fresh, ...uploads]);
      startNext();
      return results;
    },
    retry(id: string) {
      const { job } = jobs.get(id)!;
      const result = wait(id, job);
      change(id, { status: 'waiting', problem: null });
      startNext();
      return result;
    },
    /** Stops an upload, or takes a failed one off the list. */
    cancel(id: string) {
      const waiting = jobs.get(id);
      if (!waiting?.job.stop()) return;
      jobs.delete(id);
      set(uploads.filter((upload) => upload.id !== id));
      waiting.settle(null);
      startNext();
    }
  };
}
