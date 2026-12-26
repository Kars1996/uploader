import { Button } from '@/components/ui/button';
import { formatSize } from '@/lib/format';
import type { Upload } from '@/lib/uploads/queue';

import { PreviewBox } from './file-preview';
import { useFilesSession } from './files-provider';
import { ProgressBar } from './progress-bar';
import { PanelBody, PanelButtons } from './side-panel';

/** A file that is still on its way, or that did not arrive. */
export function UploadPanel({ upload }: { upload: Upload }) {
  const { retryUpload, cancelUpload } = useFilesSession();
  const { id, name, size, thumb, status, done, encrypted, problem } = upload;
  const isFailed = status === 'failed';
  const doing = encrypted ? 'Encrypting and uploading' : 'Uploading';

  return (
    <>
      <PanelBody>
        <PreviewBox name={name} picture={thumb} />
        <div className='mx-1 -mt-1 -mb-2 flex h-10 items-center gap-3'>
          <p className='min-w-0 flex-1 truncate text-xl font-semibold'>
            <bdi>{name}</bdi>
          </p>
          <p className='text-dim flex-none'>{formatSize(size)}</p>
        </div>
        <div role='status' className='flex min-h-13 flex-col justify-center gap-2.5 px-1'>
          {isFailed ? (
            <p className='text-danger'>{problem}</p>
          ) : (
            <>
              <p className='text-dim'>{status === 'waiting' ? 'Waiting for the other files' : doing}</p>
              <ProgressBar label={doing} done={done} />
            </>
          )}
        </div>
      </PanelBody>
      <PanelButtons>
        {isFailed && (
          <Button size='sm' onClick={() => retryUpload(id)}>
            Try again
          </Button>
        )}
        <Button look='danger' size='sm' className='ml-auto' onClick={() => cancelUpload(id)}>
          {isFailed ? 'Remove' : 'Cancel'}
        </Button>
      </PanelButtons>
    </>
  );
}
