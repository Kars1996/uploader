import { NAME_MAX, type Audience, type Lifetime } from '@/constants';
import type { FileItem } from '@/lib/contract';
import { encryptedSize, makeFileKey, readFileKey } from '@/lib/crypto/file-key';
import { removeLocation } from '@/lib/photos/remove-location';

import { readLooks } from './looks';
import type { Job, Report } from './queue';
import { readFile } from './read-file';
import { saveKey } from './saved-keys';
import { createSender, type Sender } from './sender';
import { transport } from './transport';

const MOST_CLEANED_BYTES = 100 * 1024 * 1024;

export type NewUploadSettings = { lifetime: Lifetime; audience: Audience; encrypted: boolean };

type Prepared = {
  blob: Blob;
  name: string;
  folderId: string | null;
  settings: NewUploadSettings;
  replaces?: string;
};

/** Cuts a name that is too long, and keeps its ending. */
function fitName(name: string) {
  if (name.length <= NAME_MAX) return name;
  const ending = /\.\w{1,10}$/.exec(name)?.[0] ?? '';
  return name.slice(0, NAME_MAX - ending.length).trimEnd() + ending;
}

async function withoutLocation(blob: Blob) {
  if (!blob.type.startsWith('image/') || blob.size > MOST_CLEANED_BYTES) return blob;
  const bytes = new Uint8Array(
    await blob.arrayBuffer().catch(() => {
      throw new Error("This file can't be read. It was moved or changed.");
    })
  );
  removeLocation(bytes, blob.type);
  return new Blob([bytes], { type: blob.type });
}

async function makeSender({ blob, name, folderId, settings, replaces }: Prepared, report: Report, signal: AbortSignal) {
  const { width, height, thumb } = await readLooks(blob);
  if (thumb) report({ thumb: URL.createObjectURL(thumb) });
  const keyText = settings.encrypted ? makeFileKey() : null;
  const size = keyText ? encryptedSize(blob.size) : blob.size;
  const input = { name, type: blob.type, size, folderId, ...settings, width, height, replaces };
  const key = keyText ? await readFileKey(keyText) : null;
  return { sender: createSender({ blob, input, key, transport, signal }), keyText };
}

type JobOptions = {
  prepare: (report: Report, signal: AbortSignal) => Promise<Prepared>;
  /** How much of the bar is over once the bytes are ready to send. */
  readShare?: number;
  onFinished: (file: FileItem) => void;
};

function createJob({ prepare, readShare = 0, onFinished }: JobOptions): Job {
  const controller = new AbortController();
  const { signal } = controller;
  let ready: { sender: Sender; keyText: string | null } | null = null;

  return {
    async run(report) {
      ready ??= await makeSender(await prepare(report, signal), report, signal);
      const file = await ready.sender.send((done) => report({ done: readShare + done * (1 - readShare) }));
      if (ready.keyText) saveKey(file.id, ready.keyText);
      onFinished(file);
      return file;
    },
    stop() {
      if (ready?.sender.isFinishing()) return false;
      controller.abort();
      ready?.sender.discard();
      return true;
    }
  };
}

type FileJobOptions = {
  picked: File;
  folderId: string | null;
  settings: NewUploadSettings;
  shouldRemoveLocation: () => Promise<boolean>;
  onFinished: (file: FileItem) => void;
};

export function createFileJob({ picked, folderId, settings, shouldRemoveLocation, onFinished }: FileJobOptions) {
  return createJob({
    async prepare() {
      const blob = (await shouldRemoveLocation()) ? await withoutLocation(picked) : picked;
      return { blob, name: fitName(picked.name), folderId, settings };
    },
    onFinished
  });
}

/** Sends a file again with encryption turned on or off. */
export function createReplaceJob(file: FileItem, onFinished: (file: FileItem) => void) {
  const readShare = 0.5;
  return createJob({
    async prepare(report, signal) {
      const blob = await readFile(file, (done) => report({ done: done * readShare }), signal);
      const { id, name, folderId, lifetime, audience, encrypted } = file;
      return { blob, name, folderId, settings: { lifetime, audience, encrypted: !encrypted }, replaces: id };
    },
    readShare,
    onFinished
  });
}
