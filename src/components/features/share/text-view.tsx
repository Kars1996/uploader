'use client';

import { useEffect, useState } from 'react';

import { cn } from '@/lib/utils';

type TextViewProps = { name: string; address: string; onFail: () => void };

export function TextView({ name, address, onFail }: TextViewProps) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    const leaving = new AbortController();
    fetch(address, { signal: leaving.signal })
      .then((response) => (response.ok ? response.text() : Promise.reject(new Error('No text'))))
      .then(setText)
      .catch(() => {
        if (!leaving.signal.aborted) onFail();
      });
    return () => leaving.abort();
  }, [address, onFail]);

  return (
    <pre
      tabIndex={0}
      role='region'
      aria-label={name}
      aria-busy={text === null}
      className={cn(
        'text-soft size-full [scrollbar-width:thin] [scrollbar-color:var(--color-control-hover)_transparent] overflow-auto p-5 font-mono text-sm leading-6 wrap-anywhere whitespace-pre-wrap -outline-offset-2 transition-opacity duration-300 min-[761px]:p-7',
        text === null && 'opacity-0'
      )}
    >
      {text}
    </pre>
  );
}
