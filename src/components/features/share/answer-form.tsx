'use client';

import { useId, useRef, useState } from 'react';

import { useAnimate, useReducedMotion } from 'motion/react';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';

type AnswerFormProps = {
  label: string;
  placeholder: string;
  type: 'password' | 'text';
  /** What is wrong with the answer from before. */
  problem?: string;
  /** Throws an error with a message for the person when the answer is wrong. */
  onAnswer: (text: string) => Promise<unknown>;
};

/** One field with an Open button. A wrong answer shakes it. */
export function AnswerForm({ label, placeholder, type, problem, onAnswer }: AnswerFormProps) {
  const [text, setText] = useState('');
  const [wrong, setWrong] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [box, animate] = useAnimate<HTMLFormElement>();
  const isStill = useReducedMotion();
  const problemId = useId();
  const shown = wrong ?? problem;

  async function answer() {
    if (isBusy) return;
    if (!text.trim()) return input.current?.focus();
    setIsBusy(true);
    setWrong(null);
    try {
      await onAnswer(text);
    } catch (error) {
      setWrong((error as Error).message);
      if (type === 'password') setText('');
      input.current?.focus();
      if (!isStill) void animate(box.current, { x: [0, -8, 8, -8, 8, 0] }, { duration: 0.4 });
    }
    setIsBusy(false);
  }

  return (
    <>
      <form
        ref={box}
        onSubmit={(event) => {
          event.preventDefault();
          void answer();
        }}
      >
        <Field
          ref={input}
          label={label}
          placeholder={placeholder}
          type={type}
          autoComplete='off'
          autoCapitalize='none'
          spellCheck={false}
          aria-invalid={Boolean(shown)}
          aria-describedby={problemId}
          readOnly={isBusy}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setWrong('');
          }}
          boxClassName='mt-2 h-15 bg-surface pr-2 pl-5'
        >
          <Button type='submit' look='solid' className='h-11' aria-busy={isBusy}>
            Open
          </Button>
        </Field>
      </form>
      <p id={problemId} role='alert' className='text-danger -mt-1 min-h-6'>
        {shown}
      </p>
    </>
  );
}
