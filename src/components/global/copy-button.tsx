'use client';

import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';

const COPIED_MS = 2000;

type CopyButtonProps = Omit<React.ComponentProps<typeof Button>, 'onClick'> & {
  /** Gives `false` when nothing was copied. */
  copy: () => Promise<boolean>;
};

/** Says "Copied" for a moment. */
export function CopyButton({ copy, ...props }: CopyButtonProps) {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [isCopied]);

  return (
    <Button look='solid' onClick={async () => setIsCopied(await copy())} {...props}>
      {isCopied ? 'Copied' : 'Copy'}
    </Button>
  );
}
