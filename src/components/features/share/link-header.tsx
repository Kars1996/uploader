'use client';

import { useState } from 'react';

import { toast } from 'sonner';

import { Brand } from '@/components/global/brand';
import { Button } from '@/components/ui/button';
import { callApi } from '@/lib/api';

type LinkHeaderProps = {
  /** Where a report goes, after `/api`. `null` hides the button. */
  reportPath: string | null;
};

/** The top of a page that someone opened from a link. */
export function LinkHeader({ reportPath }: LinkHeaderProps) {
  const [isReported, setIsReported] = useState(false);

  async function report(path: string) {
    setIsReported(true);
    try {
      await callApi('POST', path);
      toast('Report sent');
    } catch (error) {
      setIsReported(false);
      toast((error as Error).message);
    }
  }

  return (
    <header className='flex h-17 items-center gap-4.5 px-4 min-[761px]:h-20 min-[761px]:px-8'>
      <Brand />
      {reportPath && (
        <Button
          look='bare'
          size='sm'
          className='ml-auto max-[761px]:h-11'
          disabled={isReported}
          onClick={() => void report(reportPath)}
        >
          Report
        </Button>
      )}
    </header>
  );
}
