'use client';

import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { SecretText } from '@/components/global/secret-text';
import { Button } from '@/components/ui/button';
import type { FileItem } from '@/lib/contract';
import { formatMoment } from '@/lib/format';
import { readFile } from '@/lib/uploads/read-file';
import { cn } from '@/lib/utils';

import { AudiencePart } from './audience-part';
import { DeletePart } from './delete-part';
import { LinkField } from './link-field';
import { isKeyMissing } from './links';
import { OpenButton } from './open-button';
import { NameField, PanelName } from './panel-name';
import { PanelBody, PanelButtons } from './side-panel';
import { useFileChange } from './use-file-change';

export function SecretCard({ className, children }: React.PropsWithChildren<{ className?: string }>) {
  return (
    <div
      className={cn(
        'bg-leaf text-leaf-ink max-h-105 min-h-52.5 flex-none [scrollbar-width:none] overflow-y-auto rounded-[22px] p-5 font-mono text-[15px] leading-[1.75] font-medium',
        className
      )}
    >
      {children}
    </div>
  );
}

type SecretPanelProps = { file: FileItem; onDelete: (file: FileItem) => void };

export function SecretPanel({ file, onDelete }: SecretPanelProps) {
  return file.closedAt ? (
    <>
      <PanelBody>
        <SecretCard className='bg-control min-h-30' />
        <PanelName name={file.name} />
        <p className='text-soft px-1'>Opened {formatMoment(file.closedAt)}, then deleted.</p>
      </PanelBody>
      <PanelButtons>
        <Button look='danger' size='sm' className='ml-auto' onClick={() => onDelete(file)}>
          Remove
        </Button>
      </PanelButtons>
    </>
  ) : (
    <LiveSecret file={file} onDelete={onDelete} />
  );
}

function LiveSecret({ file, onDelete }: SecretPanelProps) {
  const [isShown, setIsShown] = useState(false);
  const change = useFileChange(file.id);
  const { data: text, isError } = useQuery({
    queryKey: ['secret-text', file.id],
    queryFn: async () => (await readFile(file)).text(),
    enabled: !isKeyMissing(file),
    staleTime: Infinity,
    gcTime: 0
  });

  return (
    <>
      <PanelBody>
        <SecretCard>
          {isError && "It didn't load."}
          {text !== undefined && <SecretText text={text} isCovered={!isShown} />}
        </SecretCard>
        <NameField name={file.name} onSave={(name) => change({ name })} />
        <LinkField linked={file} />
        <AudiencePart file={file} onChange={change} />
        <DeletePart file={file} onChange={change} />
      </PanelBody>
      <PanelButtons>
        <Button size='sm' disabled={text === undefined} onClick={() => setIsShown(!isShown)}>
          {isShown ? 'Hide' : 'Show'}
        </Button>
        <OpenButton linked={file} />
        <Button look='danger' size='sm' className='ml-auto' onClick={() => onDelete(file)}>
          Delete
        </Button>
      </PanelButtons>
    </>
  );
}
