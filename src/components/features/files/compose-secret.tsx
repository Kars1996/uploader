'use client';

import { useEffect, useRef } from 'react';

import { Field } from '@/components/ui/field';
import { NAME_MAX, SECRET_MAX, type Lifetime, type OpenLimit } from '@/constants';

import { ComposeForm } from './compose-form';
import { DeletePart } from './delete-part';

type SecretDraft = { text: string; name: string; lifetime: Lifetime; openLimit: OpenLimit };

export const EMPTY_SECRET: SecretDraft = { text: '', name: '', lifetime: 'week', openLimit: 1 };

type ComposeSecretProps = {
  draft: SecretDraft;
  onChange: (draft: SecretDraft) => void;
  onMake: () => void;
};

export function ComposeSecret({ draft, onChange, onMake }: ComposeSecretProps) {
  const text = useRef<HTMLTextAreaElement>(null);

  useEffect(() => text.current?.focus({ preventScroll: true }), []);

  return (
    <ComposeForm title='New secret' canMake={draft.text.trim() !== ''} onMake={onMake}>
      <textarea
        ref={text}
        aria-label='Secret'
        placeholder='Paste a password, a key or a .env file'
        spellCheck={false}
        autoComplete='off'
        autoCapitalize='none'
        maxLength={SECRET_MAX}
        value={draft.text}
        onChange={(event) => onChange({ ...draft, text: event.target.value })}
        className='bg-leaf text-leaf-ink caret-blue placeholder:text-leaf-dim max-stack:text-base h-52.5 flex-none resize-none rounded-[22px] px-5 py-4.5 font-mono text-[15px] leading-[1.75] font-medium transition-shadow duration-200 outline-none focus:shadow-[0_0_0_3px_var(--color-blue)]'
      />
      <Field
        label='Name'
        placeholder='Name'
        autoComplete='off'
        maxLength={NAME_MAX}
        value={draft.name}
        onChange={(event) => onChange({ ...draft, name: event.target.value })}
        boxClassName='max-stack:bg-surface flex-none pl-5'
      />
      <DeletePart file={draft} onChange={(change) => onChange({ ...draft, ...change })} />
    </ComposeForm>
  );
}
