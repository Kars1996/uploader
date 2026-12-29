'use client';

import { useState } from 'react';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { useFileDrop } from '@/hooks/use-file-drop';
import type { AskState } from '@/lib/contract';

import { AskLeaf } from './ask-leaf';
import { useSending } from './use-sending';

function leafAt(target: EventTarget | null) {
  return target instanceof Element ? target.closest<HTMLElement>('[data-leaf]')?.dataset.leaf : undefined;
}

type AskFormProps = { code: string; keyText: string; first: AskState };

/** A place for everything someone asked for, and one button that sends it. */
export function AskForm({ code, keyText, first }: AskFormProps) {
  const { from, wants } = first;
  const { leaves, progress, readyCount, unsentCount, pick, type, takeOut, send } = useSending(code, wants);
  const [isDone, setIsDone] = useState(wants.every(({ isSent }) => isSent));
  const isFixed = isDone || progress !== null;

  /** The first file goes where it was dropped, and the others to the places that are still free. */
  function drop(files: File[], target: EventTarget | null) {
    if (isFixed) return;
    const takesFiles = leaves.filter(({ kind }) => kind === 'file');
    const aimed = takesFiles.filter(({ id }) => id === leafAt(target));
    const free = takesFiles.filter((leaf) => !leaf.isSent && !leaf.file && !aimed.includes(leaf));
    const places = [...aimed, ...free];
    for (const [index, { id }] of places.entries()) if (files[index]) pick(id, files[index]);
    if (files.length > places.length) toast('Each place takes one file. Zip them to send more.');
  }
  const overId = leafAt(useFileDrop(drop));

  async function sendAll() {
    try {
      await send(keyText);
      setIsDone(true);
    } catch (error) {
      toast((error as Error).message);
    }
  }

  const count = wants.length;
  const title = isDone ? `Sent to ${from}` : `${from} asked for ${count} ${count === 1 ? 'thing' : 'things'}`;
  const text = count === 1 ? "It's locked on your device, so only" : "They're locked on your device, so only";
  const isPart = readyCount > 0 && readyCount < unsentCount;
  const sendSays = isPart ? `Send ${readyCount} of ${unsentCount}` : 'Send';

  return (
    <>
      <main className='grid min-h-0 content-start justify-items-center px-5 pt-5 min-[1001px]:content-center min-[1001px]:px-12'>
        <h1 className='display-text text-center text-[clamp(40px,4.4vw,60px)] text-balance'>{title}</h1>
        <p role='status' className='text-soft mt-3.5 text-center text-[17px] min-[1001px]:text-lg'>
          {isDone ? 'You can close this page.' : `${text} ${from} can open ${count === 1 ? 'it' : 'them'}.`}
        </p>
        <ul className='mt-7.5 flex w-full max-w-295 flex-col gap-3.5 min-[1001px]:mt-21 min-[1001px]:flex-row min-[1001px]:flex-wrap min-[1001px]:justify-center min-[1001px]:gap-x-6.5 min-[1001px]:gap-y-16'>
          {leaves.map((leaf, index) => (
            <AskLeaf
              key={leaf.id}
              leaf={leaf}
              place={index}
              isOver={leaf.id === overId}
              isFixed={isFixed}
              onPick={(file) => pick(leaf.id, file)}
              onType={(typed) => type(leaf.id, typed)}
              onTakeOut={() => takeOut(leaf.id)}
            />
          ))}
        </ul>
      </main>
      <footer className='flex justify-center px-5 pt-5.5 pb-7 min-[1001px]:pt-7.5 min-[1001px]:pb-12'>
        {isDone ? (
          <Button size='lg' className='max-[1001px]:w-full' onClick={() => setIsDone(false)}>
            Send something else
          </Button>
        ) : (
          <Button
            look='solid'
            size='lg'
            className='min-w-44 text-[17px] tabular-nums max-[1001px]:w-full'
            disabled={!readyCount || progress !== null}
            onClick={() => void sendAll()}
          >
            {progress === null ? sendSays : `Sending ${Math.round(progress * 100)}%`}
          </Button>
        )}
      </footer>
    </>
  );
}
