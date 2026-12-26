import { FaLock } from 'react-icons/fa6';

import { AUDIENCE_CHOICES } from '@/components/features/files/choices';
import { FilePreview, PreviewBox } from '@/components/features/files/file-preview';
import { describeLeft } from '@/components/features/files/list-entries';
import { PanelBody, PanelButtons } from '@/components/features/files/side-panel';
import { Avatar } from '@/components/global/avatar';
import { Button } from '@/components/ui/button';
import type { StaffFile } from '@/lib/contract';
import { plainSize } from '@/lib/crypto/file-key';
import { formatDate, formatSize } from '@/lib/format';

import { rawAddress } from './raw-address';

type StaffPanelProps = { file: StaffFile; now: number; onDelete: () => void };

export function StaffPanel({ file, now, onDelete }: StaffPanelProps) {
  const { name, size, encrypted, person, opens, openLimit } = file;
  const raw = rawAddress(file.id);

  return (
    <>
      <PanelBody>
        {encrypted ? (
          <PreviewBox name={name} picture={null}>
            <span className='bg-well max-stack:bg-surface text-dim absolute inset-0 flex flex-col items-center justify-center gap-4 font-sans text-base font-normal tracking-normal'>
              <FaLock className='text-3xl' />
              Only the full link can unlock it
            </span>
          </PreviewBox>
        ) : (
          <FilePreview file={file} picture={file.thumb} raw={raw} />
        )}
        <h3 dir='auto' className='mx-1 text-xl font-semibold wrap-anywhere'>
          {name}
        </h3>
        <dl className='mx-1 flex flex-col'>
          <Fact name='Uploaded by'>
            <Avatar name={person.username ?? person.name} picture={person.picture} className='size-7' />
            <bdi className='truncate'>{person.username ?? person.name}</bdi>
          </Fact>
          <Fact name='Uploaded'>{formatDate(file.createdAt)}</Fact>
          <Fact name='Size'>{formatSize(encrypted ? plainSize(size) : size)}</Fact>
          <Fact name='Who can open it'>{AUDIENCE_CHOICES.find(({ value }) => value === file.audience)?.name}</Fact>
          <Fact name='Opens'>{openLimit === null ? opens : `${opens} of ${openLimit}`}</Fact>
          <Fact name='Kept'>{describeLeft(file, now) || "Until it's deleted"}</Fact>
        </dl>
      </PanelBody>
      <PanelButtons>
        {!encrypted && (
          <>
            <Button asChild size='sm'>
              <a href={raw} target='_blank' rel='noreferrer'>
                Open
              </a>
            </Button>
            <Button asChild size='sm'>
              <a href={`${raw}?download`} download={name}>
                Download
              </a>
            </Button>
          </>
        )}
        <Button look='danger' size='sm' className='ml-auto' onClick={onDelete}>
          Delete
        </Button>
      </PanelButtons>
    </>
  );
}

function Fact({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className='flex min-h-11 items-center justify-between gap-6'>
      <dt className='text-dim flex-none'>{name}</dt>
      <dd className='flex min-w-0 items-center gap-2.5 font-medium'>{children}</dd>
    </div>
  );
}
