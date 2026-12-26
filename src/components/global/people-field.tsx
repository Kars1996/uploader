'use client';

import { useState } from 'react';

import { FaXmark } from 'react-icons/fa6';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';

import { Avatar } from '@/components/global/avatar';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { personInput, type Guest } from '@/lib/contract';

type PersonFieldProps = {
  /** The button's name, such as "Invite". */
  action: string;
  /** Gets a checked KARS ID or email. The text stays in the field when this fails. */
  onAdd: (value: string) => Promise<unknown>;
};

/** A field that adds someone by KARS ID or email. */
export function PersonField({ action, onAdd }: PersonFieldProps) {
  const [text, setText] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  async function add() {
    if (!text.trim() || isAdding) return;
    const checked = personInput.safeParse({ value: text });
    if (!checked.success) return toast(checked.error.issues[0]?.message);

    setIsAdding(true);
    await onAdd(checked.data.value).then(
      () => setText(''),
      (error: Error) => toast(error.message)
    );
    setIsAdding(false);
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void add();
      }}
    >
      <Field
        label='KARS ID or email'
        placeholder='KARS ID or email'
        autoComplete='off'
        autoCapitalize='none'
        spellCheck={false}
        maxLength={254}
        value={text}
        onChange={(event) => setText(event.target.value)}
      >
        <Button type='submit' size='sm' disabled={isAdding}>
          {action}
        </Button>
      </Field>
    </form>
  );
}

type PeopleFieldProps<Person extends Guest> = PersonFieldProps & {
  people: Person[];
  onRemove: (person: Person) => void;
};

/** The same field, with everyone who was added as chips below it. */
export function PeopleField<Person extends Guest>({ people, action, onAdd, onRemove }: PeopleFieldProps<Person>) {
  return (
    <>
      <PersonField action={action} onAdd={onAdd} />
      {people.length > 0 && (
        <ul className='mt-2.5 flex flex-wrap gap-2'>
          <AnimatePresence initial={false} mode='popLayout'>
            {people.map((person) => (
              <motion.li
                key={person.value}
                layout='position'
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.2 }}
                className='max-w-full'
              >
                <button
                  type='button'
                  aria-label={`Remove ${person.value}`}
                  title={person.name ? `Remove ${person.name}` : 'Remove'}
                  onClick={() => onRemove(person)}
                  className='bg-control hover:bg-control-hover flex h-11 max-w-full items-center gap-2.25 rounded-full pr-3.5 pl-1.25 text-[15px] font-medium transition-colors duration-250 md:h-10'
                >
                  <Avatar name={person.value} picture={person.picture} className='size-7.5' />
                  <span className='truncate'>{person.value}</span>
                  <FaXmark className='text-dim flex-none text-[10px]' />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </>
  );
}
