'use client';

import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { PeopleField } from '@/components/global/people-field';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Segments } from '@/components/ui/segments';
import { PASSWORD_MAX } from '@/constants';
import { useDraft } from '@/hooks/use-draft';
import type { ChangeFileInput, FileItem } from '@/lib/contract';
import { copyText } from '@/lib/copy';
import { makePassword } from '@/lib/passwords';

import { inviteGuest, removeGuest } from './change-file';
import { AUDIENCE_CHOICES } from './choices';

const SEGMENT_CHOICES = AUDIENCE_CHOICES.map(({ value, name }) => ({
  value,
  name: value === 'invited' ? 'Invited' : name
}));

type AudiencePartProps = { file: FileItem; onChange: (input: ChangeFileInput) => void };

/** Who can open a file, with the password or the guest list that goes with it. */
export function AudiencePart({ file, onChange }: AudiencePartProps) {
  const client = useQueryClient();
  const password = useDraft({ value: file.password ?? '', onSave: (text) => onChange({ password: text }) });

  async function replacePassword() {
    const next = makePassword();
    onChange({ password: next });
    toast((await copyText(next)) ? 'Password copied' : 'The password was changed');
  }

  return (
    <div className='px-1'>
      <h2 className='text-dim mb-2.5 font-medium'>Who can open it</h2>
      <Segments
        label='Who can open it'
        options={SEGMENT_CHOICES}
        value={file.audience}
        onPick={(audience) => onChange({ audience })}
        className='max-stack:bg-surface -mx-1'
      />
      <Folding isOpen={file.audience === 'password'}>
        <Field
          label='Password'
          placeholder='Password'
          autoComplete='off'
          spellCheck={false}
          maxLength={PASSWORD_MAX}
          boxClassName='max-stack:bg-surface pl-5'
          {...password}
        >
          <Button size='sm' onClick={() => void replacePassword()}>
            New one
          </Button>
        </Field>
      </Folding>
      <Folding isOpen={file.audience === 'invited'}>
        <PeopleField
          people={file.guests}
          action='Invite'
          onAdd={async (value) => {
            await inviteGuest(client, file.id, value);
            toast(`Invited ${value}`);
          }}
          onRemove={(guest) => {
            removeGuest(client, file, guest).catch((error: Error) => toast(error.message));
          }}
        />
      </Folding>
    </div>
  );
}

function Folding({ isOpen, children }: React.PropsWithChildren<{ isOpen: boolean }>) {
  return (
    <div
      inert={!isOpen}
      data-open={isOpen}
      className='group ease-move -mx-1 grid grid-rows-[0fr] transition-[grid-template-rows] duration-400 data-[open=true]:grid-rows-[1fr]'
    >
      <div className='invisible min-h-0 overflow-hidden transition-[visibility] duration-400 group-data-[open=true]:visible'>
        <div className='pt-2.5'>{children}</div>
      </div>
    </div>
  );
}
