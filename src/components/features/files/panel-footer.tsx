'use client';

import { useState } from 'react';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import type { FileItem } from '@/lib/contract';
import { readFile, saveBlob } from '@/lib/uploads/read-file';

import { fullLink, isKeyMissing } from './links';
import { PanelButtons } from './side-panel';

type PanelFooterProps = { file: FileItem; onDelete: (file: FileItem) => void };

export function PanelFooter({ file, onDelete }: PanelFooterProps) {
  const isLocked = isKeyMissing(file);

  return (
    <PanelButtons>
      {isLocked ? (
        <Button size='sm' disabled>
          Open
        </Button>
      ) : (
        <Button asChild size='sm'>
          <a href={fullLink(file)} target='_blank' rel='noreferrer'>
            Open
          </a>
        </Button>
      )}
      {file.encrypted ? (
        <EncryptedDownload file={file} isLocked={isLocked} />
      ) : (
        <Button asChild size='sm'>
          <a href={`/api/files/${file.id}/raw?download`} download={file.name}>
            Download
          </a>
        </Button>
      )}
      <Button look='danger' size='sm' className='ml-auto' onClick={() => onDelete(file)}>
        Delete
      </Button>
    </PanelButtons>
  );
}

function EncryptedDownload({ file, isLocked }: { file: FileItem; isLocked: boolean }) {
  const [done, setDone] = useState<number | null>(null);

  async function download() {
    setDone(0);
    try {
      saveBlob(await readFile(file, setDone), file.name);
    } catch {
      toast("The file couldn't be downloaded. Try again.");
    }
    setDone(null);
  }

  return (
    <Button size='sm' disabled={isLocked || done !== null} onClick={() => void download()} className='tabular-nums'>
      {done === null ? 'Download' : `Downloading ${Math.round(done * 100)}%`}
    </Button>
  );
}
