import Image from 'next/image';

import { FaPlay } from 'react-icons/fa6';

import { Avatar } from '@/components/global/avatar';
import { embedInput, type Embed, type Viewer } from '@/lib/contract';
import { fillEmbedText } from '@/lib/embeds/fill';
import { notoSans } from '@/lib/fonts';
import { cn } from '@/lib/utils';

import type { PreviewFile, PreviewKind } from './preview-files';

const DEFAULT_COLOUR = '#3f7bff';

/** A channel in Discord. Its colours and sizes are Discord's own. */
export function DiscordPreview({ children }: { children?: React.ReactNode }) {
  return (
    <div
      className={cn(
        notoSans.className,
        'stack:min-h-0 stack:flex-1 flex flex-col overflow-hidden rounded-[28px] bg-[#1a1a1e] leading-[1.375] text-[#dfe0e2]'
      )}
    >
      <div className='flex h-13 flex-none items-center gap-2 px-5 font-semibold shadow-[inset_0_-1px_#ffffff12]'>
        <span className='text-[22px] font-normal text-[#80848e]'>#</span>general
      </div>
      <div className='stack:min-h-0 stack:overflow-hidden stack:p-5 flex min-h-100 flex-1 flex-col justify-end p-4'>
        {children}
      </div>
      <div className='stack:flex mx-5 mb-5 hidden h-14 flex-none items-center rounded-[10px] bg-[#222327] px-4.5 text-[#8b8d94]'>
        Message #general
      </div>
    </div>
  );
}

type PreviewMessageProps = { viewer: Viewer; embed: Embed; file: PreviewFile; kind: PreviewKind };

export function PreviewMessage({ viewer, embed, file, kind }: PreviewMessageProps) {
  const name = viewer.username ?? viewer.name;
  const isCard = embed.style === 'card';
  const lines = [
    { part: 'site', text: embed.site, look: 'text-xs leading-4 text-[#c4c5c9]' },
    { part: 'author', text: embed.author, look: 'font-semibold text-white' },
    { part: 'title', text: embed.title, look: 'text-base leading-5.5 font-semibold text-[#4c9fff]' },
    { part: 'text', text: embed.text, look: 'whitespace-pre-line' }
  ]
    .map((line) => ({ ...line, text: fillEmbedText(line.text, file).trim() }))
    .filter(({ text }) => text);
  const colour = embedInput.shape.colour.safeParse(embed.colour).data ?? DEFAULT_COLOUR;

  return (
    <div className='stack:gap-4 grid grid-cols-[40px_minmax(0,1fr)] gap-3'>
      <Avatar name={name} picture={viewer.picture} />
      <div>
        <h3 className='flex items-baseline gap-2 font-medium text-white'>
          <span className='truncate'>{name}</span>
          <time className='flex-none text-xs font-normal text-[#949ba4]'>Today at 21:14</time>
        </h3>
        <span className='wrap-anywhere text-[#4c9fff]'>https://{file.link}</span>
        {isCard && (
          <div
            style={{ borderColor: colour }}
            className='mt-1.5 grid w-fit max-w-108 grid-cols-[minmax(0,1fr)_auto] gap-x-4 rounded border-l-4 bg-[#242429] pt-2 pr-4 pb-4 pl-3 text-sm leading-4.5 transition-colors duration-250'
          >
            <div className='min-w-0'>
              {lines.map(({ part, text, look }) => (
                <p key={part} className={cn('mt-2 wrap-anywhere', look)}>
                  {text}
                </p>
              ))}
            </div>
            {file.picture && embed.picture === 'small' && (
              <span className='relative mt-2 size-20 overflow-hidden rounded'>
                <Image src={file.picture} alt='' fill unoptimized className='object-cover' />
              </span>
            )}
            {kind !== 'file' && embed.picture === 'large' && (
              <Picture file={file} kind={kind} className='col-span-2 mt-4 rounded' />
            )}
          </div>
        )}
        {!isCard && kind !== 'file' && <Picture file={file} kind={kind} className='mt-1.5 rounded-lg' />}
      </div>
    </div>
  );
}

type PictureProps = { file: PreviewFile; kind: PreviewKind; className: string };

function Picture({ file, kind, className }: PictureProps) {
  return (
    <div
      className={cn(
        'bg-well stack:h-65 relative grid h-45 w-100 max-w-full place-items-center overflow-hidden text-white',
        className
      )}
    >
      {file.picture && <Image src={file.picture} alt='' fill unoptimized className='object-cover' />}
      {kind === 'video' && (
        <span className='relative grid size-14.5 place-items-center rounded-full bg-black/67 text-[22px]'>
          <FaPlay className='ml-0.75' />
        </span>
      )}
    </div>
  );
}
