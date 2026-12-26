'use client';

import { useState } from 'react';

const YEAR_SECONDS = 31_536_000;

/** State that this device remembers. It is a cookie, so the server renders the page with it right away. */
export function useRemembered<Value extends string>(cookie: string, initial: Value) {
  const [value, setValue] = useState(initial);

  function remember(next: Value) {
    setValue(next);
    document.cookie = `${cookie}=${encodeURIComponent(next)}; path=/; max-age=${YEAR_SECONDS}; samesite=lax`;
  }

  return [value, remember] as const;
}
