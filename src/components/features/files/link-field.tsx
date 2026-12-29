'use client';

import { CopyButton } from '@/components/global/copy-button';
import { Field } from '@/components/ui/field';

import { copyLink } from './files-session';
import { isKeyMissing, readLink, type Linked } from './links';

export function LinkField({ linked }: { linked: Linked }) {
  const isLocked = isKeyMissing(linked);

  return (
    <div>
      <Field
        label='Link'
        readOnly
        value={readLink(linked)}
        onFocus={(event) => event.target.select()}
        boxClassName='max-stack:bg-surface pl-5'
      >
        <CopyButton size='sm' disabled={isLocked} copy={() => copyLink(linked)} />
      </Field>
      {isLocked && (
        <p className='text-dim mt-2 px-1 text-[15px] leading-snug'>The full link is only in the browser that made it</p>
      )}
    </div>
  );
}
