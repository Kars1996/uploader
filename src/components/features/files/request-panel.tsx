'use client';

import { useState } from 'react';

import { FaDownload, FaEye, FaEyeSlash } from 'react-icons/fa6';
import { toast } from 'sonner';

import { tileOf } from '@/components/features/share/file-kind';
import { Button, RoundButton } from '@/components/ui/button';
import { useChangeRequest } from '@/hooks/use-requests';
import type { RequestItem, SentFile, Want } from '@/lib/contract';
import { readSentFile, saveBlob } from '@/lib/uploads/read-file';
import { cn } from '@/lib/utils';

import { ClosePart } from './close-part';
import { LinkField } from './link-field';
import { isKeyMissing } from './links';
import { OpenButton } from './open-button';
import { NameField } from './panel-name';
import { PanelBody, PanelButtons } from './side-panel';
import { Thumb } from './thumb';

type RequestPanelProps = { request: RequestItem; onDelete: (request: RequestItem) => void };

/** What someone asked for, and what has arrived. */
export function RequestPanel({ request, onDelete }: RequestPanelProps) {
  const { id, name, lifetime, wants } = request;
  const { mutate: change } = useChangeRequest();

  return (
    <>
      <PanelBody>
        <NameField name={name} onSave={(next) => change({ id, change: { name: next } })} />
        <LinkField linked={request} />
        <ul aria-label='Files' className='px-1'>
          {wants.map((want) => (
            <WantRow key={want.id} request={request} want={want} />
          ))}
        </ul>
        <ClosePart lifetime={lifetime} onPick={(next) => change({ id, change: { lifetime: next } })} />
      </PanelBody>
      <PanelButtons>
        <OpenButton linked={request} />
        <Button look='danger' size='sm' className='ml-auto' onClick={() => onDelete(request)}>
          Delete
        </Button>
      </PanelButtons>
    </>
  );
}

function WantRow({ request, want }: { request: RequestItem; want: Want }) {
  const { name, kind, file } = want;
  const [shown, setShown] = useState<{ salt: string; text: string } | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const isSecret = kind === 'secret';
  // Something else may have been sent since.
  const text = shown?.salt === file?.salt ? shown?.text : undefined;

  async function read(sent: SentFile, onRead: (blob: Blob) => void | Promise<void>) {
    setIsBusy(true);
    try {
      await onRead(await readSentFile(request.id, want.id, sent));
    } catch {
      toast(`${name} couldn't be opened. Try again.`);
    }
    setIsBusy(false);
  }

  function describe() {
    if (!file) return 'Not sent yet';
    if (isSecret) return text ?? '••••••••••••';
    return file.name;
  }

  return (
    <li className='flex min-h-16 items-center gap-3.5 py-1'>
      <Thumb
        label={file ? tileOf({ kind, name: file.name }) : ''}
        picture={null}
        className={cn('h-11 w-13 rounded-xl', !file && 'bg-transparent shadow-[inset_0_0_0_1.5px_var(--color-line)]')}
      />
      <div className='min-w-0 flex-1'>
        <p className='truncate leading-[22px] font-semibold'>
          <bdi>{name}</bdi>
        </p>
        <p
          className={cn(
            'text-dim text-[15px] leading-5',
            text === undefined ? 'truncate' : 'text-soft wrap-anywhere whitespace-pre-wrap'
          )}
        >
          <bdi>{describe()}</bdi>
        </p>
      </div>
      {file && !isSecret && (
        <WantButton
          label={`Download ${file.name}`}
          title='Download'
          disabled={isBusy || isKeyMissing(request)}
          onClick={() => void read(file, (blob) => saveBlob(blob, file.name))}
        >
          <FaDownload />
        </WantButton>
      )}
      {file && isSecret && (
        <WantButton
          label={`${text === undefined ? 'Show' : 'Hide'} ${name}`}
          title={text === undefined ? 'Show' : 'Hide'}
          disabled={isBusy || isKeyMissing(request)}
          onClick={() =>
            text === undefined
              ? void read(file, async (blob) => setShown({ salt: file.salt, text: await blob.text() }))
              : setShown(null)
          }
        >
          {text === undefined ? <FaEye /> : <FaEyeSlash />}
        </WantButton>
      )}
    </li>
  );
}

function WantButton(props: React.ComponentProps<typeof RoundButton>) {
  return (
    <RoundButton
      className='text-dim hover:bg-control hover:text-ink max-stack:-mr-2 bg-transparent text-[15px]'
      {...props}
    />
  );
}
