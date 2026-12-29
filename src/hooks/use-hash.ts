'use client';

import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
  addEventListener('hashchange', onChange);
  return () => removeEventListener('hashchange', onChange);
}

/** The part of the address after the `#`, or `null` on the server, which never gets it. */
export function useHash() {
  return useSyncExternalStore(
    subscribe,
    () => location.hash.slice(1),
    () => null
  );
}
