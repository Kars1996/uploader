'use client';

import Link from 'next/link';

import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/menu';
import { Switch } from '@/components/ui/switch';
import { NAME_MAX } from '@/constants';
import { useDraft } from '@/hooks/use-draft';
import type { ChangeFileInput, FileItem } from '@/lib/contract';
import { plainSize } from '@/lib/crypto/file-key';
import { formatSize } from '@/lib/format';
import type { Upload } from '@/lib/uploads/queue';

import { AudiencePart } from './audience-part';
import { changeFile } from './change-file';
import { LIFETIME_CHOICES, OPEN_LIMIT_CHOICES, readOpenLimit } from './choices';
import { FilePreview } from './file-preview';
import { useFilesSession } from './files-provider';
import { LinkField } from './link-field';
import { isKeyMissing } from './links';
import { PanelFooter } from './panel-footer';
import { ProgressBar } from './progress-bar';
import { PanelBody } from './side-panel';

const HALF_SELECT = 'min-w-0 flex-1 justify-between px-3.5';

type FilePanelProps = {
  file: FileItem;
  /** The upload that takes the place of this file while its encryption is turned on or off. */
  replacing: Upload | null;
  onDelete: (file: FileItem) => void;
};

/** Every setting of one file. Each one is saved as it changes. */
export function FilePanel({ file, replacing, onDelete }: FilePanelProps) {
  const client = useQueryClient();
  const { thumbOf } = useFilesSession();

  function change(input: ChangeFileInput) {
    changeFile(client, file.id, input).catch((error: Error) => toast(error.message));
  }

  return (
    <>
      <PanelBody>
        <FilePreview key={file.id} file={file} picture={thumbOf(file)} raw={`/api/files/${file.id}/raw`} />
        <NameField file={file} onSave={(name) => change({ name })} />
        <LinkField file={file} />
        <AudiencePart file={file} onChange={change} />
        <div className='px-1'>
          <h2 className='text-dim mb-2.5 font-medium'>Delete it</h2>
          <div className='-mx-1 flex gap-2'>
            <Select
              label='Delete it'
              options={LIFETIME_CHOICES}
              value={file.lifetime}
              onPick={(lifetime) => change({ lifetime })}
              className={HALF_SELECT}
            />
            <Select
              label='Delete it'
              options={OPEN_LIMIT_CHOICES}
              value={String(file.openLimit)}
              onPick={(limit) => change({ openLimit: readOpenLimit(limit) })}
              className={HALF_SELECT}
            />
          </div>
        </div>
        <div className='flex flex-col gap-3.5 px-1'>
          <EncryptionRow file={file} replacing={replacing} />
          <EmbedRow file={file} onChange={change} />
        </div>
      </PanelBody>
      <PanelFooter file={file} onDelete={onDelete} />
    </>
  );
}

function NameField({ file, onSave }: { file: FileItem; onSave: (name: string) => void }) {
  const draft = useDraft({ value: file.name, onSave });

  return (
    <label className='mx-1 -mt-1 -mb-2 flex items-baseline gap-3'>
      <span className='sr-only'>Name</span>
      <input
        dir='auto'
        spellCheck={false}
        autoComplete='off'
        maxLength={NAME_MAX}
        className='h-10 min-w-0 flex-1 bg-transparent text-xl font-semibold text-ellipsis outline-none focus:shadow-[0_2px_0_#ffffff40]'
        {...draft}
      />
      <span className='text-dim flex-none'>{formatSize(file.encrypted ? plainSize(file.size) : file.size)}</span>
    </label>
  );
}

type SettingRowProps = React.PropsWithChildren<{ name: string; says?: React.ReactNode }>;

function SettingRow({ name, says, children }: SettingRowProps) {
  return (
    <div className='flex min-h-11 items-center gap-3.5 font-medium'>
      <div className='min-w-0 flex-1'>
        {name}
        {says && <div className='text-dim text-[15px] leading-[1.35] font-normal'>{says}</div>}
      </div>
      {children}
    </div>
  );
}

function EncryptionRow({ file, replacing }: { file: FileItem; replacing: Upload | null }) {
  const { turnEncryption } = useFilesSession();
  const isLocked = isKeyMissing(file);
  const doing = replacing?.encrypted ? 'Encrypting and uploading' : 'Decrypting and uploading';
  const says = file.encrypted && 'Only the full link can unlock it';

  return (
    <SettingRow
      name='End-to-end encryption'
      says={replacing ? <ProgressBar label={doing} done={replacing.done} className='mt-2 mb-1.5' /> : says}
    >
      <span title={isLocked ? 'Only the browser that uploaded it can turn this off' : undefined} className='flex'>
        <Switch
          label='End-to-end encryption'
          checked={replacing ? replacing.encrypted : file.encrypted}
          disabled={isLocked || replacing !== null}
          onCheckedChange={() => void turnEncryption(file)}
        />
      </span>
    </SettingRow>
  );
}

type EmbedRowProps = { file: FileItem; onChange: (input: ChangeFileInput) => void };

function EmbedRow({ file, onChange }: EmbedRowProps) {
  return (
    <SettingRow name='Discord embed' says={file.encrypted && "Off, because Discord can't open encrypted files"}>
      {!file.encrypted && (
        <Button asChild size='sm'>
          <Link href='/embeds'>Edit</Link>
        </Button>
      )}
      <Switch
        label='Discord embed'
        checked={file.embed && !file.encrypted}
        disabled={file.encrypted}
        onCheckedChange={(embed) => onChange({ embed })}
      />
    </SettingRow>
  );
}
