'use client';

import { useEffect, useRef, useState } from 'react';

import type { AskState } from '@/lib/contract';
import { encryptedSize, makeFileKey, readSentKey } from '@/lib/crypto/file-key';
import { fitName } from '@/lib/uploads/fit-name';
import { createSender } from '@/lib/uploads/sender';
import { createAskTransport } from '@/lib/uploads/transport';

/** One wanted thing, with the file or the text of a secret that someone gave for it here. */
export type Leaf = AskState['wants'][number] & { file: File | null; text: string };

export function isFilled({ file, text }: Leaf) {
  return file !== null || text.trim() !== '';
}

/** Everything someone picks for a request, and how it is sent. */
export function useSending(code: string, first: AskState['wants']) {
  const [leaves, setLeaves] = useState<Leaf[]>(() => first.map((want) => ({ ...want, file: null, text: '' })));
  /** From 0 to 1 while it runs. */
  const [progress, setProgress] = useState<number | null>(null);
  const running = useRef<AbortController | null>(null);
  const isSending = progress !== null;
  const unsent = leaves.filter(({ isSent }) => !isSent);
  const ready = unsent.filter(isFilled);

  useEffect(() => () => running.current?.abort(), []);

  useEffect(() => {
    if (!isSending) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [isSending]);

  function change(id: string, values: Partial<Leaf>) {
    setLeaves((all) => all.map((leaf) => (leaf.id === id ? { ...leaf, ...values } : leaf)));
  }

  /** Sends one thing after the other. What has arrived stays there when a later one fails. */
  async function send(keyText: string) {
    const { signal } = (running.current = new AbortController());
    const transport = createAskTransport(code);
    setProgress(0);
    try {
      for (const [index, { id, name, file, text }] of ready.entries()) {
        const blob = file ?? new File([text], name, { type: 'text/plain' });
        const salt = makeFileKey();
        const input = { wantId: id, name: fitName(blob.name), type: blob.type, size: encryptedSize(blob.size), salt };
        const key = await readSentKey(keyText, salt);
        if (!key) throw new Error('Part of the link is missing.');
        const sender = createSender({ blob, input, key, transport, signal });
        try {
          await sender.send((done) => setProgress((index + done) / ready.length));
        } catch (error) {
          sender.discard();
          throw error;
        }
        change(id, { isSent: true, text: '' });
      }
    } finally {
      setProgress(null);
    }
  }

  return {
    leaves,
    progress,
    readyCount: ready.length,
    unsentCount: unsent.length,
    pick: (id: string, file: File) => change(id, { file, isSent: false }),
    type: (id: string, text: string) => change(id, { text }),
    /** Makes room for something else. What was sent before stays until that is sent. */
    takeOut: (id: string) => change(id, { file: null, isSent: false }),
    send
  };
}
