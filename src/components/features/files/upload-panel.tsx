import { Button } from '@/components/ui/button';
import { formatSize } from '@/lib/format';
import type { Upload } from '@/lib/uploads/queue';

import { PreviewBox } from './file-preview';
import { useFilesSession } from './files-provider';
import { PanelName } from './panel-name';
import { ProgressBar } from './progress-bar';
import { SecretCard } from './secret-panel';
import { PanelBody, PanelButtons } from './side-panel';

/** A file that is still on its way, or that did not arrive. */
export function UploadPanel({ upload }: { upload: Upload }) {
  const { retryUpload, cancelUpload } = useFilesSession();
  const { id, kind, name, size, thumb, status, done, encrypted, problem } = upload;
  const isFailed = status === 'failed';
  const doing = encrypted ? 'Encrypting and uploading' : 'Uploading';

  return (
    <>
      <PanelBody>
        {kind === 'secret' ? <SecretCard /> : <PreviewBox name={name} picture={thumb} />}
        <PanelName name={name}>{kind === 'file' && <p className='text-dim flex-none'>{formatSize(size)}</p>}</PanelName>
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
