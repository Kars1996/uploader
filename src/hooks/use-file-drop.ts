'use client';

import { useEffect, useEffectEvent, useState } from 'react';

import { toast } from 'sonner';

function hasFiles(transfer: DataTransfer | null): transfer is DataTransfer {
  return transfer?.types.includes('Files') ?? false;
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

/** Takes files that are dropped anywhere on the page. Gives what they are over, or `null` when there are none. */
export function useFileDrop(onDrop: (files: File[], at: EventTarget | null) => void) {
  const [overWhat, setOverWhat] = useState<EventTarget | null>(null);
  const take = useEffectEvent(onDrop);

  useEffect(() => {
    function over(event: DragEvent) {
      if (!hasFiles(event.dataTransfer)) return;
      event.preventDefault();
      setOverWhat(event.target);
    }
    function leave(event: DragEvent) {
      if (!event.relatedTarget) setOverWhat(null);
    }
    function drop(event: DragEvent) {
      if (!hasFiles(event.dataTransfer)) return;
      event.preventDefault();
      setOverWhat(null);
      const { files, hasFolders } = readDropped(event.dataTransfer);
      if (hasFolders) toast("Folders can't be uploaded. Drop the files in it.");
      if (files.length) take(files, event.target);
    }
    addEventListener('dragover', over);
    addEventListener('dragleave', leave);
    addEventListener('drop', drop);
    return () => {
      removeEventListener('dragover', over);
      removeEventListener('dragleave', leave);
      removeEventListener('drop', drop);
    };
  }, []);

  return overWhat;
}
