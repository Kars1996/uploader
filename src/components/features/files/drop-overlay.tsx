'use client';

import Image from 'next/image';
import { useEffect } from 'react';

import { AnimatePresence, motion } from 'motion/react';

import icon from '@/app/icon.png';
import { useFileDrop } from '@/hooks/use-file-drop';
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

type DropOverlayProps = { settings: NewUploadSettings; onDrop: (files: File[]) => void };

/** Takes files that are dropped anywhere on the page, or pasted. */
export function DropOverlay({ settings, onDrop }: DropOverlayProps) {
  const isOver = useFileDrop(onDrop) !== null;

  useEffect(() => {
    function paste(event: ClipboardEvent) {
      const files = [...(event.clipboardData?.files ?? [])];
      const isInField = event.target instanceof Element && event.target.matches('input, textarea');
      // Some apps copy a picture of the text next to it.
      const isText = isInField && event.clipboardData?.types.includes('text/plain');
      if (!files.length || isText) return;
      event.preventDefault();
      onDrop(files);
    }
    addEventListener('paste', paste);
    return () => removeEventListener('paste', paste);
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
          <Image src={icon} alt='' width={96} height={96} className='mb-3.5' />
          <p className='display-text stack:text-[64px] text-[40px]'>Drop to upload</p>
          <p className='text-soft text-lg'>{describe(settings)}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
