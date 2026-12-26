'use client';

import { useRef } from 'react';
import { flushSync } from 'react-dom';

import { AnimatePresence, motion } from 'motion/react';

import { Button } from '@/components/ui/button';
import { Segments } from '@/components/ui/segments';
import { embedInput, type Embed } from '@/lib/contract';
import { EMBED_BITS, fillEmbedText, type EmbedFile } from '@/lib/embeds/fill';
import { cn } from '@/lib/utils';

import { ColourPicker } from './colour-picker';

type TextPart = 'site' | 'author' | 'title' | 'text';

const PART_NAME = 'mb-2 ml-1 block text-dim font-medium';
const PART_INPUT =
  'block w-full bg-well px-4.5 outline-none transition-shadow duration-200 focus:shadow-[inset_0_0_0_2px_#ffffff26]';

const STYLES = [
  { value: 'card', name: 'A card' },
  { value: 'file', name: 'Only the file' }
] as const;

const PICTURES = [
  { value: 'large', name: 'Large' },
  { value: 'small', name: 'Small' },
  { value: 'none', name: 'None' }
] as const;

type EmbedFormProps = {
  embed: Embed;
  /** The file in the preview, for the tips on the buttons. */
  file: EmbedFile;
  isSaved: boolean;
  isSaving: boolean;
  /** A folder with its own embed can go back to the one for all files. */
  hasOwn: boolean;
  onChange: (change: Partial<Embed>) => void;
  onSave: () => void;
  onUseSame: () => void;
};

export function EmbedForm(props: EmbedFormProps) {
  const { embed, file, isSaved, isSaving, hasOwn, onChange, onSave, onUseSame } = props;
  const form = useRef<HTMLFormElement>(null);
  const lastPart = useRef<TextPart | null>(null);

  /** Puts a bit where the cursor was last, or at the end of the description. */
  function insert(bit: string) {
    const part = lastPart.current ?? 'text';
    const input = form.current?.elements.namedItem(part);
    if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return;

    const text = embed[part];
    const start = lastPart.current ? (input.selectionStart ?? text.length) : text.length;
    const end = lastPart.current ? (input.selectionEnd ?? start) : start;
    const added = lastPart.current || !text ? bit : ` ${bit}`;
    const next = text.slice(0, start) + added + text.slice(end);
    if (next.length > input.maxLength) return;

    flushSync(() => onChange({ [part]: next }));
    input.focus();
    input.setSelectionRange(start + added.length, start + added.length);
  }

  function renderPart(part: TextPart, name: string) {
    const input = {
      name: part,
      value: embed[part],
      maxLength: embedInput.shape[part].maxLength ?? undefined,
      autoComplete: 'off',
      onFocus: () => {
        lastPart.current = part;
      },
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        onChange({ [part]: event.target.value })
    };
    return (
      <label className='block min-w-0'>
        <span className={PART_NAME}>{name}</span>
        {part === 'text' ? (
          <textarea {...input} className={cn(PART_INPUT, 'h-19 resize-none rounded-[22px] py-3')} />
        ) : (
          <input {...input} className={cn(PART_INPUT, 'h-12 rounded-full')} />
        )}
      </label>
    );
  }

  return (
    <form
      ref={form}
      aria-label='Embed'
      onSubmit={(event) => {
        event.preventDefault();
        if (!isSaved) onSave();
      }}
      className='bg-surface stack:max-h-full stack:self-start flex min-h-0 flex-col overflow-hidden rounded-[36px]'
    >
      <div className='stack:px-6 stack:pt-6 stack:pb-4 min-h-0 flex-1 [scrollbar-width:none] overflow-y-auto px-4 pt-5 pb-2'>
        <h2 className={PART_NAME}>Discord shows</h2>
        <Segments label='Discord shows' options={STYLES} value={embed.style} onPick={(style) => onChange({ style })} />
        <AnimatePresence initial={false}>
          {embed.style === 'card' && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
              className='overflow-hidden'
            >
              <div className='flex flex-col gap-4 pt-4'>
                <div className='grid grid-cols-[minmax(0,1fr)] gap-x-3 gap-y-4 min-[481px]:grid-cols-2'>
                  {renderPart('site', 'Site name')}
                  {renderPart('author', 'Author')}
                </div>
                {renderPart('title', 'Title')}
                {renderPart('text', 'Description')}
                <div role='group' aria-label='Insert' className='-mt-1 flex flex-wrap items-center gap-1.5'>
                  {EMBED_BITS.map(({ bit, name }) => (
                    <button
                      key={bit}
                      type='button'
                      title={fillEmbedText(bit, file) || undefined}
                      onClick={() => insert(bit)}
                      className='text-soft hover:bg-control h-11 rounded-full px-3.25 text-[15px] font-medium shadow-[inset_0_0_0_1.5px_var(--color-line)] transition-colors duration-200 md:h-9'
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <div>
                  <h2 className={PART_NAME}>Picture</h2>
                  <Segments
                    label='Picture'
                    options={PICTURES}
                    value={embed.picture}
                    onPick={(picture) => onChange({ picture })}
                  />
                </div>
                <div>
                  <h2 className={PART_NAME}>Colour</h2>
                  <ColourPicker
                    value={embed.colour}
                    isWrong={!embedInput.shape.colour.safeParse(embed.colour).success}
                    onChange={(colour) => onChange({ colour })}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className='stack:px-6 stack:pt-3.5 stack:pb-6 flex items-center justify-between gap-2 px-4 pt-3 pb-4.5'>
        {hasOwn && (
          <Button look='bare' size='sm' className='-ml-2' disabled={isSaving} onClick={onUseSame}>
            Same as all files
          </Button>
        )}
        <Button type='submit' look='solid' className='ml-auto' disabled={isSaved || isSaving}>
          {isSaved ? 'Saved' : 'Save embed'}
        </Button>
      </div>
    </form>
  );
}
