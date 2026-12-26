'use client';

import { useRef, useState } from 'react';

type DraftOptions = {
  value: string;
  /** Gets the new text without spaces around it. Text that is empty or the same is not saved. */
  onSave: (text: string) => void;
};

/** Props for a text field that saves on Enter or when someone leaves it. Escape brings the old text back. */
export function useDraft({ value, onSave }: DraftOptions) {
  const [draft, setDraft] = useState<string | null>(null);
  const [lastValue, setLastValue] = useState(value);
  const isUndoing = useRef(false);

  if (value !== lastValue) {
    setLastValue(value);
    setDraft(null);
  }

  return {
    value: draft ?? value,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => setDraft(event.target.value),
    onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
      if (event.nativeEvent.isComposing || (event.key !== 'Enter' && event.key !== 'Escape')) return;
      event.stopPropagation();
      isUndoing.current = event.key === 'Escape';
      event.currentTarget.blur();
    },
    onBlur() {
      const text = draft?.trim();
      const isSaved = Boolean(text) && text !== value && !isUndoing.current;
      isUndoing.current = false;
      // The new text stays until the new value arrives, so the old one never flashes.
      setDraft(isSaved ? text! : null);
      if (isSaved) onSave(text!);
    }
  };
}
