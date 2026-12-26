'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';

import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';

import icon from '@/app/icon.svg';
import type { NewUploadSettings } from '@/lib/uploads/jobs';

import { NEW_LIFETIME_CHOICES } from './choices';

const WHO = {
  anyone: 'Anyone with the link can open it',
  password: 'Opens with a password',
  invited: 'Only invited people can open it'
};

function describe({ audience, lifetime }: NewUploadSettings) {
  if (lifetime === 'never') return WHO[audience];
  const ending = NEW_LIFETIME_CHOICES.find(({ value }) => value === lifetime)!.name;
  return `${WHO[audience]}, ${ending.replace('Deletes', 'deleted')}`;
}

/** Leaves out folders, which a browser hands over as files that can't be read. */
function readDropped(transfer: DataTransfer) {
  const items = [...transfer.items].filter(({ kind }) => kind === 'file');
  const files = items.flatMap((item) => {
    if (item.webkitGetAsEntry()?.isDirectory) return [];
    return item.getAsFile() ?? [];
  });
  return { files, hasFolders: files.length < items.length };
}

type DropOverlayProps = { settings: NewUploadSettings; onDrop: (files: File[]) => void };

/** Takes files that are dropped anywhere on the page, or pasted. */
export function DropOverlay({ settings, onDrop }: DropOverlayProps) {
  const [isOver, setIsOver] = useState(false);

  useEffect(() => {
    function hasFiles(event: DragEvent) {
      return event.dataTransfer?.types.includes('Files') ?? false;
    }
    function over(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setIsOver(true);
    }
    function leave(event: DragEvent) {
      if (!event.relatedTarget) setIsOver(false);
    }
    function drop(event: DragEvent) {
      if (!event.dataTransfer || !hasFiles(event)) return;
      event.preventDefault();
      setIsOver(false);
      const { files, hasFolders } = readDropped(event.dataTransfer);
      if (hasFolders) toast("Folders can't be uploaded. Drop the files in it.");
      if (files.length) onDrop(files);
    }
    function paste(event: ClipboardEvent) {
      const files = [...(event.clipboardData?.files ?? [])];
      if (!files.length) return;
      event.preventDefault();
      onDrop(files);
    }
    addEventListener('dragover', over);
    addEventListener('dragleave', leave);
    addEventListener('drop', drop);
    addEventListener('paste', paste);
    return () => {
      removeEventListener('dragover', over);
      removeEventListener('dragleave', leave);
      removeEventListener('drop', drop);
      removeEventListener('paste', paste);
    };
  }, [onDrop]);

  return (
    <AnimatePresence>
      {isOver && (
        <motion.div
          initial={{ opacity: 0, scale: 1.02 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.25, ease: [0.215, 0.61, 0.355, 1] }}
          className='bg-ground/95 pointer-events-none fixed inset-4 z-90 grid place-content-center justify-items-center gap-3.5 rounded-[40px] px-4 text-center shadow-[inset_0_0_0_2px_#ffffff30]'
        >
          <Image src={icon} alt='' width={96} height={96} unoptimized className='mb-3.5' />
          <p className='display-text stack:text-[64px] text-[40px]'>Drop to upload</p>
          <p className='text-soft text-lg'>{describe(settings)}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
