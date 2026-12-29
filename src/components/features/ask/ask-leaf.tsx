'use client';

import { useRef } from 'react';
import { flushSync } from 'react-dom';

import { FaXmark } from 'react-icons/fa6';
import { AnimatePresence, motion } from 'motion/react';

import { endingOf } from '@/components/features/share/file-kind';
import { PaperClip } from '@/components/global/paper-clip';
import { SECRET_MAX } from '@/constants';
import { cn } from '@/lib/utils';

import { isFilled, type Leaf } from './use-sending';

const TILTS = ['-1.6deg', '1.2deg', '-0.8deg', '1.7deg'];
const LEAF =
  'flex w-full flex-col justify-center rounded-[22px] py-4.5 pr-4.5 pl-18 text-left min-[1001px]:justify-end min-[1001px]:rounded-3xl min-[1001px]:p-5.5';
const EMPTY_LEAF =
  'bg-surface transition-[background-color,scale] duration-250 min-[1001px]:h-67.5 data-[over=true]:scale-103 data-[over=true]:bg-control-hover';

type AskLeafProps = {
  leaf: Leaf;
  place: number;
  /** A dragged file is over it. */
  isOver: boolean;
  /** Nothing can change while it is sent, and after that. */
  isFixed: boolean;
  onPick: (file: File) => void;
  onType: (text: string) => void;
  onTakeOut: () => void;
};

/** A place for one wanted thing. What someone puts in it comes in as a sheet of paper, held by the clip. */
export function AskLeaf({ leaf, place, isOver, isFixed, onPick, onType, onTakeOut }: AskLeafProps) {
  const { id, name, kind, isSent, file, text } = leaf;
  const input = useRef<HTMLInputElement>(null);
  const isSecret = kind === 'secret';
  const isOnPaper = isSent || file !== null;
  const item = useRef<HTMLLIElement>(null);

  /** The control that was pressed goes away with the change, so the focus moves to the one that comes in. */
  function changeAndFocus(change: () => void, selector: string) {
    flushSync(change);
    item.current?.querySelector<HTMLElement>(selector)?.focus();
  }

  return (
    <li
      ref={item}
      data-leaf={id}
      className='relative min-w-0 min-[1001px]:w-[calc((100%-78px)/4)] min-[1001px]:min-w-60'
    >
      <PaperClip
        className={cn(
          'absolute -top-2.5 left-5 z-2 w-8.5 transition-colors duration-400 min-[1001px]:-top-8.5 min-[1001px]:left-6.5 min-[1001px]:w-12.5',
          isSent || isFilled(leaf) ? 'text-blue' : 'text-line'
        )}
      />
      {isSecret ? (
        <div inert={isOnPaper} className={cn(LEAF, EMPTY_LEAF, 'h-35')}>
          <b className='truncate text-lg leading-tight font-semibold'>{name}</b>
          <textarea
            aria-label={name}
            placeholder='Type or paste it'
            rows={1}
            spellCheck={false}
            autoComplete='off'
            autoCapitalize='none'
            maxLength={SECRET_MAX}
            readOnly={isFixed}
            value={text}
            onChange={(event) => onType(event.target.value)}
            className='bg-well placeholder:text-placeholder mt-2.5 h-12.5 w-full flex-none resize-none [scrollbar-width:none] rounded-full px-4.5 py-3.25 leading-6 outline-none focus:shadow-[inset_0_0_0_2px_#ffffff30] min-[1001px]:mt-3.5'
          />
        </div>
      ) : (
        <button
          type='button'
          data-over={isOver}
          inert={isOnPaper}
          disabled={isFixed}
          onClick={() => input.current?.click()}
          className={cn(LEAF, EMPTY_LEAF, 'enabled:hover:bg-control h-24')}
        >
          <b className='w-full truncate text-lg leading-tight font-semibold'>{name}</b>
          <small className='text-dim mt-1 text-base'>{isFixed ? 'Not sent yet' : 'Choose a file'}</small>
        </button>
      )}
      <input
        ref={input}
        type='file'
        hidden
        onChange={(event) => {
          const [picked] = event.target.files ?? [];
          if (picked) changeAndFocus(() => onPick(picked), '[data-take-out]');
          event.target.value = '';
        }}
      />
      <AnimatePresence initial={false}>
        {isOnPaper && (
          <motion.div
            initial={{ opacity: 0, y: 130 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 130 }}
            transition={{ duration: 0.6, ease: [0.32, 0.72, 0, 1] }}
            style={{ '--tilt': TILTS[place % TILTS.length] } as React.CSSProperties}
            className={cn(LEAF, 'bg-leaf text-leaf-ink absolute inset-0 min-[1001px]:rotate-(--tilt)')}
          >
            {file && (
              <span
                aria-hidden
                className={cn(
                  'display-text absolute top-1/2 right-5 -translate-y-1/2 text-[22px] opacity-35 min-[1001px]:top-5 min-[1001px]:translate-y-0 min-[1001px]:text-3xl',
                  !isFixed && 'right-15.5'
                )}
              >
                {endingOf(file.name)}
              </span>
            )}
            {!isFixed && (
              <button
                type='button'
                data-take-out
                aria-label={isSent ? `Send another ${name}` : `Take out ${file?.name}`}
                title={isSent ? 'Send another one' : 'Take out'}
                onClick={() => changeAndFocus(onTakeOut, 'button, textarea')}
                className='hover:bg-leaf-ink/10 absolute top-1/2 right-3 grid size-11 -translate-y-1/2 place-items-center rounded-full text-sm transition-colors duration-250 min-[1001px]:top-3 min-[1001px]:translate-y-0'
              >
                <FaXmark />
              </button>
            )}
            <b className='truncate text-lg leading-tight font-semibold max-[1001px]:pr-24'>{name}</b>
            <small className='text-leaf-dim mt-1 truncate text-base max-[1001px]:pr-24'>
              {file?.name ?? (isSecret ? '••••••••••••' : 'Sent')}
            </small>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}
