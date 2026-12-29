'use client';

import { useRef } from 'react';

import { FaArrowUp, FaLock } from 'react-icons/fa6';

import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/menu';
import type { NewUploadSettings } from '@/lib/uploads/jobs';

import { AUDIENCE_CHOICES, NEW_LIFETIME_CHOICES } from './choices';

/** What someone is making in the panel. */
export type Composing = 'secret' | 'request';

type UploadBarProps = {
  settings: NewUploadSettings;
  onChange: (settings: NewUploadSettings) => void;
  onPick: (files: File[]) => void;
  onCompose: (what: Composing) => void;
};

const SELECT = 'max-stack:gap-1.75 max-stack:px-3 max-stack:text-[15px] flex-none';

export function UploadBar({ settings, onChange, onPick, onCompose }: UploadBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className='bg-surface stack:rounded-[36px] flex flex-wrap items-center gap-2.5 rounded-[30px] p-2.5'>
      <Button look='solid' className='max-stack:w-full' onClick={() => inputRef.current?.click()}>
        <FaArrowUp />
        Upload
      </Button>
      <input
        ref={inputRef}
        type='file'
        multiple
        hidden
        onChange={(event) => {
          onPick([...(event.target.files ?? [])]);
          event.target.value = '';
        }}
      />
      <Button className='max-stack:flex-1' onClick={() => onCompose('secret')}>
        New secret
      </Button>
      <Button className='max-stack:flex-1' onClick={() => onCompose('request')}>
        Ask for files
      </Button>
      <div
        role='group'
        aria-label='New uploads'
        className='max-stack:w-full max-stack:gap-1.5 max-stack:overflow-x-auto stack:ml-auto flex [scrollbar-width:none] gap-2 rounded-full'
      >
        <Select
          label='Delete new uploads'
          options={NEW_LIFETIME_CHOICES}
          value={settings.lifetime}
          onPick={(lifetime) => onChange({ ...settings, lifetime })}
          className={SELECT}
        />
        <Select
          label='Who can open new uploads'
          options={AUDIENCE_CHOICES}
          value={settings.audience}
          onPick={(audience) => onChange({ ...settings, audience })}
          className={SELECT}
        />
        <button
          type='button'
          aria-label='Encrypt'
          aria-pressed={settings.encrypted}
          title='Files are locked in your browser before they upload'
          onClick={() => onChange({ ...settings, encrypted: !settings.encrypted })}
          className='text-dim hover:text-ink aria-pressed:bg-ink aria-pressed:text-ground max-stack:w-11 max-stack:justify-center max-stack:px-0 flex h-11 flex-none items-center gap-2.25 rounded-full px-4 font-medium shadow-[inset_0_0_0_1.5px_var(--color-line)] transition-[background-color,color,box-shadow] duration-250 aria-pressed:shadow-none'
        >
          <FaLock className='text-[13px]' />
          <span className='max-stack:hidden'>Encrypt</span>
        </button>
      </div>
    </div>
  );
}
