'use client';

import { useEffect, useRef } from 'react';

import { FaPlus, FaXmark } from 'react-icons/fa6';
import { AnimatePresence, motion } from 'motion/react';

import { Button, RoundButton } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { NAME_MAX, WANTS_MAX, type Kind, type Lifetime } from '@/constants';

import { ComposeForm } from './compose-form';
import { ClosePart } from './close-part';

type WantDraft = { id: number; name: string; kind: Kind };

type RequestDraft = { name: string; lifetime: Lifetime; wants: WantDraft[] };

export const EMPTY_REQUEST: RequestDraft = {
  name: '',
  lifetime: 'month',
  wants: [
    { id: 1, name: '', kind: 'file' },
    { id: 2, name: '', kind: 'file' },
    { id: 3, name: '', kind: 'secret' }
  ]
};

const FILE_HINTS = ['Logo', 'Photos'];

/** Drops the lines that nobody filled in. */
export function namedWants({ wants }: RequestDraft) {
  return wants.filter(({ name }) => name.trim()).map(({ name, kind }) => ({ name, kind }));
}

type ComposeRequestProps = {
  draft: RequestDraft;
  isMaking: boolean;
  onChange: (draft: RequestDraft) => void;
  onMake: () => void;
};

export function ComposeRequest({ draft, isMaking, onChange, onMake }: ComposeRequestProps) {
  const name = useRef<HTMLInputElement>(null);
  const { wants } = draft;

  useEffect(() => name.current?.focus({ preventScroll: true }), []);

  function addWant() {
    const id = Math.max(0, ...wants.map((want) => want.id)) + 1;
    onChange({ ...draft, wants: [...wants, { id, name: '', kind: 'file' }] });
  }

  return (
    <ComposeForm title='Ask for files' canMake={namedWants(draft).length > 0 && !isMaking} onMake={onMake}>
      <Field
        ref={name}
        label='What it is for'
        placeholder='What it is for'
        autoComplete='off'
        maxLength={NAME_MAX}
        value={draft.name}
        onChange={(event) => onChange({ ...draft, name: event.target.value })}
        boxClassName='max-stack:bg-surface flex-none pl-5'
      />
      <ul aria-label='Things to ask for'>
        <AnimatePresence initial={false}>
          {wants.map((want, index) => (
            <motion.li
              key={want.id}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
            >
              <WantField
                want={want}
                place={index}
                onChange={(next) =>
                  onChange({ ...draft, wants: wants.map((other) => (other.id === next.id ? next : other)) })
                }
                onRemove={() => onChange({ ...draft, wants: wants.filter(({ id }) => id !== want.id) })}
              />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <Button size='sm' className='-mt-2 self-start' disabled={wants.length >= WANTS_MAX} onClick={addWant}>
        <FaPlus />
        Add another
      </Button>
      <ClosePart lifetime={draft.lifetime} onPick={(lifetime) => onChange({ ...draft, lifetime })} />
    </ComposeForm>
  );
}

type WantFieldProps = {
  want: WantDraft;
  place: number;
  onChange: (want: WantDraft) => void;
  onRemove: () => void;
};

function WantField({ want, place, onChange, onRemove }: WantFieldProps) {
  const isSecret = want.kind === 'secret';
  const other = isSecret ? 'file' : 'secret';

  return (
    <div className='flex items-center gap-1.5 pb-2'>
      <Field
        label={`Thing ${place + 1}`}
        placeholder={isSecret ? 'Hosting login' : (FILE_HINTS[place] ?? 'File')}
        autoComplete='off'
        maxLength={NAME_MAX}
        value={want.name}
        onChange={(event) => onChange({ ...want, name: event.target.value })}
        boxClassName='max-stack:bg-surface min-w-0 flex-1 pl-5'
      >
        <Button
          size='sm'
          className='min-w-21'
          title={`Ask for a ${other} instead`}
          onClick={() => onChange({ ...want, kind: other })}
        >
          {isSecret ? 'Secret' : 'File'}
        </Button>
      </Field>
      <RoundButton
        label={`Remove ${want.name || `thing ${place + 1}`}`}
        title='Remove'
        onClick={onRemove}
        className='text-dim hover:bg-control hover:text-ink max-stack:-mr-2 bg-transparent text-[13px]'
      >
        <FaXmark />
      </RoundButton>
    </div>
  );
}
