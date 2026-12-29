'use client';

import { useSyncExternalStore } from 'react';

import { formatMoment } from '@/lib/format';

function subscribe() {
  return () => {};
}

/** Such as `today at 14:02`. It is `null` on the server, which doesn't know the time where someone is. */
export function useMoment(date: string | null) {
  return useSyncExternalStore(
    subscribe,
    () => date && formatMoment(date),
    () => null
  );
}
