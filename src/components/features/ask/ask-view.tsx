'use client';

import { MotionConfig } from 'motion/react';

import { AskPanel } from '@/components/features/share/ask-panel';
import { KeyForm } from '@/components/features/share/key-form';
import { LinkHeader } from '@/components/features/share/link-header';
import { QuietRightClick } from '@/components/global/quiet-right-click';
import { useHash } from '@/hooks/use-hash';
import type { AskState } from '@/lib/contract';
import { isFileKey } from '@/lib/crypto/file-key';

import { AskForm } from './ask-form';

type AskViewProps = {
  code: string;
  /** `null` when the link is closed. */
  first: AskState | null;
  /** The app's address without `https://`, to show what a full link looks like. */
  host: string;
  canReport: boolean;
};

/** The page where someone sends what they were asked for. */
export function AskView({ code, first, host, canReport }: AskViewProps) {
  const keyText = useHash();
  const isKeyless = keyText !== null && !isFileKey(keyText);

  return (
    <MotionConfig reducedMotion='user'>
      <QuietRightClick />
      <div className='grid min-h-svh grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto]'>
        <LinkHeader reportPath={canReport && first ? `/ask/${code}/report` : null} />
        {first && !isKeyless ? (
          <AskForm code={code} keyText={keyText ?? ''} first={first} />
        ) : (
          <main className='grid pb-23'>
            <h1 className='sr-only'>Send files</h1>
            {first ? (
              <AskPanel title='Part of the link is missing' text='Paste the full link you were sent.'>
                <KeyForm link={`${host}/ask/${code}`} onKey={(key) => location.replace(`#${key}`)} />
              </AskPanel>
            ) : (
              <AskPanel title='This link is closed' text='Ask the person who sent it for a new one.' />
            )}
          </main>
        )}
      </div>
    </MotionConfig>
  );
}
