'use client';

import { memo } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { FaRotateRight, FaXmark } from 'react-icons/fa6';
import { toast } from 'sonner';

import { tileOf } from '@/components/features/share/file-kind';
import type { MenuAction } from '@/components/ui/menu';
import type { FileItem, Folder } from '@/lib/contract';
import { copyText } from '@/lib/copy';
import type { Upload } from '@/lib/uploads/queue';

import { useFilesSession } from './files-provider';
import { copyLink } from './files-session';
import { fullLink, isKeyMissing } from './links';
import { moveFile } from './move-file';
import { ProgressBar } from './progress-bar';
import { RowButton, RowLink, RowShell } from './row-shell';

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

export const ListRow = memo(function ListRow(props: ListRowProps) {
  const { entryKey, file, upload, left, isGrid, isPicked, canDrag, onPick } = props;
  const { thumbOf, retryUpload, cancelUpload } = useFilesSession();
  const actions = useRowActions(props);
  const shown = file ?? upload!;
  const { name } = shown;
  const isFailed = upload?.status === 'failed';
  const isBusy = upload !== null && !isFailed;
  const linked = upload || file?.closedAt ? null : file;

  return (
    <RowShell
      entryKey={entryKey}
      name={name}
      label={tileOf(shown)}
      picture={file ? thumbOf(file) : (upload?.thumb ?? null)}
      second={upload ? '' : left}
      actions={actions}
      isGrid={isGrid}
      isPicked={isPicked}
      dragId={canDrag ? linked?.id : undefined}
      onPick={onPick}
    >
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
      {linked && <RowLink name={name} linked={linked} audience={linked.audience} isGrid={isGrid} />}
      {upload && !file && (
        <RowButton
          label={isFailed ? `Upload ${name} again` : `Cancel the upload of ${name}`}
          title={isFailed ? 'Try again' : 'Cancel'}
          onClick={() => (isFailed ? retryUpload(upload.id) : cancelUpload(upload.id))}
        >
          {isFailed ? <FaRotateRight /> : <FaXmark />}
        </RowButton>
      )}
    </RowShell>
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
  if (file.closedAt) return [{ name: 'Remove', onPick: () => onDelete(file), isDanger: true }];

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
