'use client';

import Image from 'next/image';
import { useCallback, useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { endingOf, kindOf } from '@/components/features/share/file-kind';
import { MediaPlayer } from '@/components/features/share/media-player';
import type { FileItem } from '@/lib/contract';
import { cn } from '@/lib/utils';

const TEXT_BYTES = 4000;

/** The box at the top of the panel: a small picture, or the letters of the type. */
export function PreviewBox({
  name,
  picture,
  children
}: React.PropsWithChildren<{ name: string; picture: string | null }>) {
  return (
    <div className='bg-well display-text text-dim stack:h-42 max-stack:bg-surface relative grid h-55 flex-none place-items-center overflow-hidden rounded-[22px] text-[44px] tracking-[-0.04em]'>
      {endingOf(name)}
      {picture && <Image src={picture} alt='' fill unoptimized className='bg-well object-cover' />}
      {children}
    </div>
  );
}

type FilePreviewProps = {
  file: Pick<FileItem, 'name' | 'type' | 'size' | 'encrypted'>;
  picture: string | null;
  /** The address of the whole file. */
  raw: string;
};

/** Shows what is in the file, on top of the small picture. An encrypted file only has the small one. */
export function FilePreview({ file, picture, raw }: FilePreviewProps) {
  const { name } = file;
  const kind = file.encrypted || file.size === 0 ? 'other' : kindOf(file);

  return (
    <PreviewBox name={name} picture={picture}>
      {kind === 'picture' && <WholePicture address={raw} name={name} />}
      {(kind === 'video' || kind === 'audio') && <Playable kind={kind} address={raw} name={name} />}
      {kind === 'text' && <TextStart address={raw} />}
    </PreviewBox>
  );
}

type PlayableProps = { kind: 'video' | 'audio'; address: string; name: string };

function Playable({ kind, address, name }: PlayableProps) {
  const [hasFailed, setHasFailed] = useState(false);
  const fail = useCallback(() => setHasFailed(true), []);
  if (hasFailed) return null;

  return (
    <div className='absolute inset-0 text-base font-normal tracking-normal'>
      <MediaPlayer kind={kind} address={address} ending={endingOf(name)} onFail={fail} hasPageKeys={false} />
    </div>
  );
}

function WholePicture({ address, name }: { address: string; name: string }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  if (state === 'failed') return null;

  return (
    <Image
      src={address}
      alt={name}
      fill
      unoptimized
      onLoad={() => setState('ready')}
      onError={() => setState('failed')}
      className={cn('object-cover transition-opacity duration-300', state === 'loading' && 'opacity-0')}
    />
  );
}

function TextStart({ address }: { address: string }) {
  const { data } = useQuery({
    queryKey: ['file-text', address],
    async queryFn() {
      const response = await fetch(address, { headers: { range: `bytes=0-${TEXT_BYTES - 1}` } });
      if (!response.ok) throw new Error('No text.');
      return response.text();
    }
  });
  if (!data) return null;

  return (
    <pre
      dir='auto'
      className='bg-well max-stack:bg-surface text-soft absolute inset-0 [scrollbar-width:none] overflow-auto p-4 font-mono text-[13px] leading-5 font-normal tracking-normal wrap-anywhere whitespace-pre-wrap'
    >
      {data}
    </pre>
  );
}
