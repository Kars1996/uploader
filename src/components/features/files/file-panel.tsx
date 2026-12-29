'use client';

import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import type { ChangeFileInput, FileItem } from '@/lib/contract';
import { plainSize } from '@/lib/crypto/file-key';
import { formatSize } from '@/lib/format';
import type { Upload } from '@/lib/uploads/queue';

import { AudiencePart } from './audience-part';
import { DeletePart } from './delete-part';
import { FilePreview } from './file-preview';
import { useFilesSession } from './files-provider';
import { LinkField } from './link-field';
import { isKeyMissing } from './links';
import { PanelFooter } from './panel-footer';
import { NameField } from './panel-name';
import { ProgressBar } from './progress-bar';
import { PanelBody } from './side-panel';
import { useFileChange } from './use-file-change';

type FilePanelProps = {
  file: FileItem;
  /** The upload that takes the place of this file while its encryption is turned on or off. */
  replacing: Upload | null;
  onDelete: (file: FileItem) => void;
};

/** Every setting of one file. Each one is saved as it changes. */
export function FilePanel({ file, replacing, onDelete }: FilePanelProps) {
  const { thumbOf } = useFilesSession();
  const change = useFileChange(file.id);

  return (
    <>
      <PanelBody>
        <FilePreview key={file.id} file={file} picture={thumbOf(file)} raw={`/api/files/${file.id}/raw`} />
        <NameField name={file.name} onSave={(name) => change({ name })}>
          <span className='text-dim flex-none'>{formatSize(file.encrypted ? plainSize(file.size) : file.size)}</span>
        </NameField>
        <LinkField linked={file} />
        <AudiencePart file={file} onChange={change} />
        <DeletePart file={file} onChange={change} />
        <div className='flex flex-col gap-3.5 px-1'>
          <EncryptionRow file={file} replacing={replacing} />
          <EmbedRow file={file} onChange={change} />
        </div>
      </PanelBody>
      <PanelFooter file={file} onDelete={onDelete} />
    </>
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
