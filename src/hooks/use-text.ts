'use client';

import { useEffect, useState } from 'react';

/** The text at an address, or `null` until it is here. */
export function useText(address: string, onFail?: () => void) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    const leaving = new AbortController();
    fetch(address, { signal: leaving.signal })
      .then((response) => (response.ok ? response.text() : Promise.reject(new Error('No text'))))
      .then(setText)
      .catch(() => {
        if (!leaving.signal.aborted) onFail?.();
      });
    return () => leaving.abort();
  }, [address, onFail]);

  return text;
}
