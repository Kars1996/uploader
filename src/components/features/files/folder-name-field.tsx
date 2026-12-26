'use client';

import { useRef } from 'react';

import { FOLDER_NAME_MAX } from '@/constants';

type FolderNameFieldProps = {
  name?: string;
  onSave: (name: string) => void;
  onClose: () => void;
};

/** Saves on Enter or when someone leaves it. Escape closes it. */
export function FolderNameField({ name = '', onSave, onClose }: FolderNameFieldProps) {
  const isClosing = useRef(false);

  return (
    <input
      autoFocus
      aria-label='Folder name'
      placeholder='Folder name'
      autoComplete='off'
      maxLength={FOLDER_NAME_MAX}
      defaultValue={name}
      onFocus={(event) => event.target.select()}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Escape') isClosing.current = true;
        if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
      }}
      onBlur={(event) => {
        const text = event.target.value.trim();
        if (text && text !== name && !isClosing.current) onSave(text);
        onClose();
      }}
      className='bg-on placeholder:text-placeholder h-10 w-35 flex-none rounded-full px-3.75 outline-none'
    />
  );
}
