'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { useMediaQuery } from '@/hooks/use-media-query';

/** The panel covers the whole screen of a phone, so the phone's own way back closes it too. */
export function usePhonePanel() {
  const isWide = useMediaQuery('(min-width: 56.3125rem)');
  const [isOpen, setIsOpen] = useState(false);
  const backRef = useRef<HTMLButtonElement>(null);
  const openedFrom = useRef<HTMLElement | null>(null);

  const open = useCallback(() => {
    if (isWide) return;
    openedFrom.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    history.pushState(null, '');
    setIsOpen(true);
  }, [isWide]);

  const close = useCallback(() => {
    if (isOpen) history.back();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    backRef.current?.focus({ preventScroll: true });

    function shut() {
      setIsOpen(false);
    }
    function shutWithEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) history.back();
    }
    addEventListener('popstate', shut);
    addEventListener('keydown', shutWithEscape);
    return () => {
      removeEventListener('popstate', shut);
      removeEventListener('keydown', shutWithEscape);
      // The page behind the panel only takes the focus again after the render.
      openedFrom.current?.focus({ preventScroll: true });
    };
  }, [isOpen]);

  return { isOpen: isOpen && !isWide, open, close, backRef };
}

export type PhonePanel = ReturnType<typeof usePhonePanel>;
