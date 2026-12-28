'use client';

import { useEffect } from 'react';

import { toast } from 'sonner';

import { TOAST_ON_PAPER } from './toast-look';

const MESSAGES: Record<string, string> = {
  denied: 'You did not finish signing in.',
  expired: 'Signing in took too long. Try again.',
  offline: 'KARS ID did not answer. Try again in a minute.'
};

/** Says why a sign-in failed, once. A reload does not say it again. */
export function SignInProblem({ error }: { error: string }) {
  useEffect(() => {
    // The toaster only hears messages that come after its own first effect.
    const later = setTimeout(() => {
      if (MESSAGES[error]) toast(MESSAGES[error], { duration: 6000, className: TOAST_ON_PAPER });
      history.replaceState(null, '', '/');
    });
    return () => clearTimeout(later);
  }, [error]);

  return null;
}
