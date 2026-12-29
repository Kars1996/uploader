'use client';

import { isFileKey } from '@/lib/crypto/file-key';

import { AnswerForm } from './answer-form';

type KeyFormProps = {
  /** What a full link looks like, up to the `#`. */
  link: string;
  problem?: string;
  /** Gets the part after the `#`. */
  onKey: (key: string) => Promise<void> | void;
};

/** Asks for the full link when the end of it is missing. It takes only the key too. */
export function KeyForm({ link, problem, onKey }: KeyFormProps) {
  return (
    <AnswerForm
      label='Full link'
      placeholder={`${link}#…`}
      type='text'
      problem={problem}
      onAnswer={async (text) => {
        const key = text.trim().split('#').at(-1)!;
        if (!isFileKey(key)) throw new Error('This link is cut off too. It needs the part after the #.');
        await onKey(key);
      }}
    />
  );
}
