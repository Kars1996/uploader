'use client';

import { useEffect, useRef } from 'react';

import { useInView } from 'motion/react';

/** Put it at the end of a list in a `relative` box. It reaches up, so more loads before someone gets there. */
export function MoreSensor({ onSeen }: { onSeen: () => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isSeen = useInView(ref);

  useEffect(() => {
    if (isSeen) onSeen();
  }, [isSeen, onSeen]);

  return <span ref={ref} aria-hidden className='pointer-events-none absolute bottom-0 h-200 max-h-full w-px' />;
}
