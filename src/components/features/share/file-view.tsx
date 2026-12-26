'use client';

import Image from 'next/image';
import { useState } from 'react';

import { RightClickMenu, type MenuAction } from '@/components/ui/menu';
import type { OpenFile } from '@/lib/contract';
import { cn } from '@/lib/utils';

import { sayPictureCopied } from './copy-picture';
import { endingOf, type FileKind } from './file-kind';
import { MediaPlayer } from './media-player';
import { TextView } from './text-view';

type FileViewProps = {
  file: OpenFile;
  address: string;
  saveAddress: string;
  kind: FileKind;
  onFail: () => void;
};

function Picture({ file, address, saveAddress, onFail }: Omit<FileViewProps, 'kind'>) {
  const [isLoaded, setIsLoaded] = useState(false);

  function save() {
    const link = document.createElement('a');
    link.href = saveAddress;
    link.download = file.name;
    link.click();
  }

  const actions: MenuAction[] = [
    { name: 'Copy picture', onPick: () => void sayPictureCopied(address) },
    { name: 'Download', onPick: save }
  ];

  return (
    <RightClickMenu actions={actions}>
      <div className='relative size-full'>
        <Image
          src={address}
          alt={file.name}
          fill
          unoptimized
          loading='eager'
          onLoad={() => setIsLoaded(true)}
          onError={onFail}
          className={cn('object-contain transition-opacity duration-300', !isLoaded && 'opacity-0')}
        />
      </div>
    </RightClickMenu>
  );
}

/** `onFail` runs when the browser can't show this kind of file after all. */
export function FileView({ file, address, saveAddress, kind, onFail }: FileViewProps) {
  return (
    <div className='bg-panel relative size-full overflow-hidden min-[761px]:rounded-[28px]'>
      {kind === 'picture' && <Picture file={file} address={address} saveAddress={saveAddress} onFail={onFail} />}
      {(kind === 'video' || kind === 'audio') && (
        <MediaPlayer kind={kind} address={address} ending={endingOf(file.name)} onFail={onFail} />
      )}
      {kind === 'text' && <TextView name={file.name} address={address} onFail={onFail} />}
      {kind === 'other' && (
        <div className='text-dim display-text grid size-full place-items-center text-[64px]'>{endingOf(file.name)}</div>
      )}
    </div>
  );
}
