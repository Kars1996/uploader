'use client';

import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import type { FileItem } from '@/lib/contract';

import { copyLink } from './files-session';
import { isKeyMissing, readLink } from './links';

const COPIED_MS = 2000;

export function LinkField({ file }: { file: FileItem }) {
  const [isCopied, setIsCopied] = useState(false);
  const isLocked = isKeyMissing(file);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [isCopied]);

  return (
    <div>
      <Field
        label='Link'
        readOnly
        value={readLink(file)}
        onFocus={(event) => event.target.select()}
        boxClassName='max-stack:bg-surface pl-5'
      >
        <Button look='solid' size='sm' disabled={isLocked} onClick={async () => setIsCopied(await copyLink(file))}>
          {isCopied ? 'Copied' : 'Copy'}
        </Button>
      </Field>
      {isLocked && (
        <p className='text-dim mt-2 px-1 text-[15px] leading-snug'>
          The full link is only in the browser that uploaded it
        </p>
      )}
    </div>
  );
}
