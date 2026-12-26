'use client';

import { memo } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { FaLink, FaRotateRight, FaXmark } from 'react-icons/fa6';
import { toast } from 'sonner';

import { RoundButton } from '@/components/ui/button';
import { RightClickMenu, type MenuAction } from '@/components/ui/menu';
import type { FileItem, Folder } from '@/lib/contract';
import { copyText } from '@/lib/copy';
import type { Upload } from '@/lib/uploads/queue';
import { cn } from '@/lib/utils';

import { FILE_DRAG_TYPE } from './file-drag';
import { FileFlags } from './file-flags';
import { useFilesSession } from './files-provider';
import { fullLink, isKeyMissing } from './links';
import { copyLink } from './files-session';
import { moveFile } from './move-file';
import { ProgressBar } from './progress-bar';
import { Thumb } from './thumb';

type ListRowProps = {
  entryKey: string;
  file: FileItem | null;
  upload: Upload | null;
  /** Such as "7 days left". */
  left: string;
  isGrid: boolean;
  isPicked: boolean;
  canDrag: boolean;
  folders: Folder[];
  onPick: (key: string) => void;
  onDelete: (file: FileItem) => void;
};

const ROW_BUTTON =
  'text-dim hover:bg-control hover:text-ink col-start-4 row-span-2 row-start-1 bg-transparent text-[15px] group-data-[view=grid]:hidden roomy:col-start-5';

export const ListRow = memo(function ListRow(props: ListRowProps) {
  const { entryKey, file, upload, left, isGrid, isPicked, canDrag, onPick } = props;
  const { thumbOf, retryUpload, cancelUpload } = useFilesSession();
  const actions = useRowActions(props);
  const name = file?.name ?? upload?.name ?? '';
  const isFailed = upload?.status === 'failed';
  const isBusy = upload !== null && !isFailed;
  const second = upload ? '' : left;

  return (
    <RightClickMenu actions={actions}>
      <div
        data-picked={isPicked}
        data-view={isGrid ? 'grid' : 'list'}
        onClick={() => onPick(entryKey)}
        draggable={canDrag && file !== null && !upload}
        onDragStart={(event) => {
          if (!file) return;
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData(FILE_DRAG_TYPE, file.id);
          event.dataTransfer.setData('text/plain', file.name);
        }}
        className={cn(
          'group stack:data-[picked=true]:bg-surface hover:bg-hover relative cursor-pointer rounded-[22px] transition-colors duration-200',
          isGrid
            ? 'flex flex-col gap-2.5 p-2 pb-3'
            : 'stack:h-16 stack:gap-x-4 stack:pr-2.5 stack:pl-3 roomy:grid-cols-[52px_minmax(0,1.25fr)_minmax(0,1fr)_auto_44px] grid h-17 grid-cols-[52px_minmax(0,1fr)_auto_44px] grid-rows-[auto_auto] content-center items-center gap-x-3 pl-1.5'
        )}
      >
        <Thumb
          name={name}
          picture={file ? thumbOf(file) : (upload?.thumb ?? null)}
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
        {isBusy && (
          <ProgressBar
            label={upload.encrypted ? 'Encrypting and uploading' : 'Uploading'}
            done={upload.done}
            className={
              isGrid
                ? 'absolute inset-x-5 top-[calc(100%-68px)]'
                : 'roomy:col-end-5 roomy:w-auto roomy:row-start-1 col-start-3 row-span-2 row-start-1 w-20'
            }
          />
        )}
        {isFailed && (
          <span className='text-danger roomy:col-end-5 col-start-3 row-span-2 row-start-1 text-[15px] group-data-[view=grid]:px-1.5'>
            Failed
          </span>
        )}
        {file && !upload && (
          <FileFlags
            file={file}
            className={
              isGrid
                ? 'text-ink absolute top-4 right-4 drop-shadow-[0_1px_3px_#000c]'
                : 'roomy:col-start-4 col-start-3 row-span-2 row-start-1 min-w-16'
            }
          />
        )}
        {file && !upload && (
          <RoundButton
            label={`Copy the link to ${name}`}
            title={isKeyMissing(file) ? 'The full link is only in the browser that uploaded it' : 'Copy link'}
            disabled={isKeyMissing(file)}
            className={ROW_BUTTON}
            onClick={(event) => {
              event.stopPropagation();
              void copyLink(file);
            }}
          >
            <FaLink />
          </RoundButton>
        )}
        {upload && !file && (
          <RoundButton
            label={isFailed ? `Upload ${name} again` : `Cancel the upload of ${name}`}
            title={isFailed ? 'Try again' : 'Cancel'}
            className={ROW_BUTTON}
            onClick={(event) => {
              event.stopPropagation();
              if (isFailed) retryUpload(upload.id);
              else cancelUpload(upload.id);
            }}
          >
            {isFailed ? <FaRotateRight /> : <FaXmark />}
          </RoundButton>
        )}
      </div>
    </RightClickMenu>
  );
});

function useRowActions({ file, upload, folders, onDelete }: ListRowProps): MenuAction[] {
  const client = useQueryClient();
  const { retryUpload, cancelUpload } = useFilesSession();

  if (upload && !file) {
    const isFailed = upload.status === 'failed';
    return [
      ...(isFailed ? [{ name: 'Try again', onPick: () => retryUpload(upload.id) }] : []),
      { name: isFailed ? 'Remove' : 'Cancel', onPick: () => cancelUpload(upload.id), isDanger: true }
    ];
  }
  if (!file) return [];

  async function copyMarkdown(copied: FileItem) {
    const isCopied = await copyText(`[${copied.name.replace(/[[\]\\]/g, '\\$&')}](${fullLink(copied)})`);
    toast(isCopied ? 'Markdown copied' : "The link wasn't copied. Select it and copy it yourself.");
  }

  const current = folders.find(({ id }) => id === file.folderId);
  return [
    ...(isKeyMissing(file)
      ? []
      : [
          { name: 'Copy link', onPick: () => void copyLink(file) },
          { name: 'Copy as Markdown', onPick: () => void copyMarkdown(file) }
        ]),
    ...folders
      .filter((folder) => folder !== current)
      .map((folder) => ({
        name: `Move to ${folder.name}`,
        onPick: () => void moveFile(client, file.id, folder)
      })),
    ...(current ? [{ name: `Take out of ${current.name}`, onPick: () => void moveFile(client, file.id, null) }] : []),
    { name: 'Delete', onPick: () => onDelete(file), isDanger: true }
  ];
}
