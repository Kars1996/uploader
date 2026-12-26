'use client';

import { useEffect } from 'react';

/** Turns off the browser's own right click menu, except where someone types or picks text. */
export function QuietRightClick() {
  useEffect(() => {
    function quiet(event: MouseEvent) {
      if (event.target instanceof Element && event.target.closest('input, textarea, pre')) return;
      event.preventDefault();
    }
    addEventListener('contextmenu', quiet);
    return () => removeEventListener('contextmenu', quiet);
  }, []);

  return null;
}
