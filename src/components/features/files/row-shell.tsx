'use client';

import { FaLink } from 'react-icons/fa6';

import { RoundButton } from '@/components/ui/button';
import { RightClickMenu, type MenuAction } from '@/components/ui/menu';
import type { Audience } from '@/constants';
import { cn } from '@/lib/utils';

import { FILE_DRAG_TYPE } from './file-drag';
import { FileFlags } from './file-flags';
import { copyLink } from './files-session';
import { isKeyMissing, type Linked } from './links';
import { Thumb } from './thumb';

const ROW_BUTTON =
  'text-dim hover:bg-control hover:text-ink col-start-4 row-span-2 row-start-1 bg-transparent text-[15px] group-data-[view=grid]:hidden roomy:col-start-5';

type RowShellProps = {
  entryKey: string;
  name: string;
  /** What stands on the tile. */
  label: string;
  picture: string | null;
  /** Such as "7 days left". */
  second: string;
  actions: MenuAction[];
  isGrid: boolean;
  isPicked: boolean;
  /** The file that someone can drag to a folder. */
  dragId?: string;
  onPick: (key: string) => void;
  /** What stands at the end of the row. */
  children: React.ReactNode;
};

/** One row of the list, or one tile of the grid. */
export function RowShell(props: RowShellProps) {
  const { entryKey, name, label, picture, second, actions, isGrid, isPicked, dragId, onPick, children } = props;

  return (
    <RightClickMenu actions={actions}>
      <div
        data-picked={isPicked}
        data-view={isGrid ? 'grid' : 'list'}
        onClick={() => onPick(entryKey)}
        draggable={dragId !== undefined}
        onDragStart={(event) => {
          if (!dragId) return;
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData(FILE_DRAG_TYPE, dragId);
          event.dataTransfer.setData('text/plain', name);
        }}
        className={cn(
          'group stack:data-[picked=true]:bg-surface hover:bg-hover relative cursor-pointer rounded-[22px] transition-colors duration-200',
          isGrid
            ? 'flex flex-col gap-2.5 p-2 pb-3'
            : 'stack:h-16 stack:gap-x-4 stack:pr-2.5 stack:pl-3 roomy:grid-cols-[52px_minmax(0,1.25fr)_minmax(0,1fr)_minmax(64px,auto)_44px] grid h-17 grid-cols-[52px_minmax(0,1fr)_auto_44px] grid-rows-[auto_auto] content-center items-center gap-x-3 pl-1.5'
        )}
      >
        <Thumb
          label={label}
          picture={picture}
          className={isGrid ? 'aspect-[1.15] w-full rounded-2xl text-xl' : 'row-span-2 h-11 w-13 rounded-xl'}
        />
        <span
          role='button'
          tabIndex={0}
          aria-pressed={isPicked}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            onPick(entryKey);
          }}
          className={cn(
            'focus-visible:after:outline-focus truncate font-semibold outline-none select-none after:pointer-events-none after:absolute after:inset-0 after:rounded-[22px] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2',
            isGrid ? 'px-1.5 text-[15px]' : 'col-start-2 leading-[22px]',
            !isGrid && (second ? 'max-stack:self-end stack:row-span-2' : 'row-span-2')
          )}
        >
          <bdi>{name}</bdi>
        </span>
        {!isGrid && second && (
          <span className='text-dim stack:max-roomy:hidden max-stack:self-start roomy:col-start-3 roomy:row-start-1 roomy:row-span-2 roomy:text-base col-start-2 row-start-2 text-[15px] leading-5 whitespace-nowrap'>
            {second}
          </span>
        )}
        {children}
      </div>
    </RightClickMenu>
  );
}

export function RowButton({ onClick, ...props }: React.ComponentProps<typeof RoundButton> & { onClick: () => void }) {
  return (
    <RoundButton
      className={ROW_BUTTON}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      {...props}
    />
  );
}

type RowLinkProps = { name: string; linked: Linked; audience: Audience; isGrid: boolean };

/** The end of a row that has a link: what keeps it closed, and a button to copy it. */
export function RowLink({ name, linked, audience, isGrid }: RowLinkProps) {
  const isLocked = isKeyMissing(linked);

  return (
    <>
      <FileFlags
        file={{ encrypted: linked.encrypted, audience }}
        className={
          isGrid
            ? 'text-ink absolute top-4 right-4 drop-shadow-[0_1px_3px_#000c]'
            : 'roomy:col-start-4 col-start-3 row-span-2 row-start-1 min-w-16'
        }
      />
      <RowButton
        label={`Copy the link to ${name}`}
        title={isLocked ? 'The full link is only in the browser that made it' : 'Copy link'}
        disabled={isLocked}
        onClick={() => void copyLink(linked)}
      >
        <FaLink />
      </RowButton>
    </>
  );
}
