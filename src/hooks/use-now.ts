'use client';

import { useEffect, useState } from 'react';

/** The time in milliseconds, which moves on every few seconds. */
export function useNow(everyMs: number) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);

  return now;
}
