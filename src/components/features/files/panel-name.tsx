'use client';

import { NAME_MAX } from '@/constants';
import { useDraft } from '@/hooks/use-draft';

type PanelNameProps = { name: string; children?: React.ReactNode };

/** The name of what the panel shows. `children` stands at its end, such as the size. */
export function PanelName({ name, children }: PanelNameProps) {
  return (
    <div className='mx-1 -mt-1 -mb-2 flex h-10 items-center gap-3'>
      <p className='min-w-0 flex-1 truncate text-xl font-semibold'>
        <bdi>{name}</bdi>
      </p>
      {children}
    </div>
  );
}

type NameFieldProps = PanelNameProps & { onSave: (name: string) => void };

/** The same as a text field. */
export function NameField({ name, onSave, children }: NameFieldProps) {
  const draft = useDraft({ value: name, onSave });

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
      {children}
    </label>
  );
}
