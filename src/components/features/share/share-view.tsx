'use client';

import { useCallback, useState } from 'react';

import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { toast } from 'sonner';

import { KarsIdMark } from '@/components/global/kars-id-mark';
import { QuietRightClick } from '@/components/global/quiet-right-click';
import { Button } from '@/components/ui/button';
import type { Kind } from '@/constants';
import { useMoment } from '@/hooks/use-moment';
import type { LinkState } from '@/lib/contract';

import { AnswerForm } from './answer-form';
import { AskPanel } from './ask-panel';
import { kindOf } from './file-kind';
import { FileFooter } from './file-footer';
import { FileView } from './file-view';
import { KeyForm } from './key-form';
import { LinkHeader } from './link-header';
import { SecretView } from './secret-view';
import { keepKey, useLink, type Screen } from './use-link';

function titlesOf(kind: Kind): Record<Exclude<Screen['name'], 'file'>, string> {
  return {
    gone: `This ${kind} was deleted`,
    password: `This ${kind} has a password`,
    signed_out: 'Only invited people can open this',
    not_invited: "This account isn't invited",
    ask_once: 'You can open this once',
    keyless: 'Part of the link is missing',
    failed: `The ${kind} didn't load`,
    loading: `Opening the ${kind}`,
    decrypting: 'Decrypting on your device'
  };
}

const BIG_ACTION = 'mt-2 text-[17px]';

type ShareViewProps = {
  code: string;
  kind: Kind;
  first: LinkState;
  /** The app's address without `https://`, to show what a full link looks like. */
  host: string;
  canReport: boolean;
};

export function ShareView({ code, kind, first, host, canReport }: ShareViewProps) {
  const { screen, open, tryKey, retry } = useLink(code, first);
  const [isOpening, setIsOpening] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const openedAt = useMoment(screen.name === 'gone' ? screen.openedAt : null);
  const titles = titlesOf(kind);
  const isSecret = kind === 'secret';

  const showTile = useCallback(() => setHasFailed(true), []);

  async function openOnce() {
    setIsOpening(true);
    await open().catch((error: Error) => toast(error.message));
    setIsOpening(false);
  }

  function renderAnswer() {
    switch (screen.name) {
      case 'password':
        return <AnswerForm label='Password' placeholder='Password' type='password' onAnswer={open} />;
      case 'signed_out':
        return (
          <Button asChild look='solid' size='lg' className={BIG_ACTION}>
            <a href={screen.signIn} onClick={() => keepKey(code)}>
              Continue with <KarsIdMark />
            </a>
          </Button>
        );
      case 'not_invited':
        return (
          <Button asChild look='solid' size='lg' className={BIG_ACTION}>
            <a href={screen.signIn} onClick={() => keepKey(code)}>
              Use another account
            </a>
          </Button>
        );
      case 'ask_once':
        return (
          <Button look='solid' size='lg' className={BIG_ACTION} disabled={isOpening} onClick={() => void openOnce()}>
            {isSecret ? 'Show the secret' : 'Open the file'}
          </Button>
        );
      case 'keyless':
        return (
          <KeyForm
            link={`${host}/${code}`}
            problem={screen.isWrong ? `This is the link of another ${kind}.` : undefined}
            onKey={tryKey}
          />
        );
      case 'failed':
        return (
          <Button look='solid' size='lg' className={BIG_ACTION} onClick={retry}>
            Try again
          </Button>
        );
      case 'loading':
      case 'decrypting':
        return (
          <div
            role='progressbar'
            aria-label={titles[screen.name]}
            aria-valuenow={Math.round(screen.progress * 100)}
            className='bg-on mt-3.5 h-1.5 overflow-hidden rounded-full'
          >
            <div
              className='bg-ink size-full origin-left rounded-full transition-[scale] duration-200 ease-linear'
              style={{ scale: `${screen.progress} 1` }}
            />
          </div>
        );
    }
  }

  function renderText() {
    switch (screen.name) {
      case 'gone':
        if (!screen.openedAt) return;
        return `It was opened${openedAt ? ` ${openedAt}` : ''}. If that wasn't you, tell the person who sent it.`;
      case 'not_invited':
        return `Only invited people can open this ${kind}.`;
      case 'ask_once':
        return `It's deleted after that, so ${isSecret ? 'copy' : 'save'} it if you need it.`;
      case 'keyless':
        return 'Paste the full link you were sent.';
    }
  }

  return (
    <MotionConfig reducedMotion='user'>
      <QuietRightClick />
      <div className='grid h-svh min-h-150 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto]'>
        <LinkHeader reportPath={canReport && screen.name !== 'gone' ? `/open/${code}/report` : null} />
        <main className='grid min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]'>
          <h1 className='sr-only'>{screen.name === 'file' ? screen.file.name : `A shared ${kind}`}</h1>
          <p role='status' className='sr-only'>
            {screen.name === 'file' ? `The ${kind} is open` : titles[screen.name]}
          </p>
          <AnimatePresence initial={false}>
            {screen.name === 'file' ? (
              <motion.div
                key='file'
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, ease: [0.32, 0.72, 0, 1] }}
                className='col-start-1 row-start-1 min-h-0 min-[761px]:mx-8'
              >
                {isSecret ? (
                  <SecretView name={screen.file.name} address={screen.address} />
                ) : (
                  <FileView {...screen} kind={hasFailed ? 'other' : kindOf(screen.file)} onFail={showTile} />
                )}
              </motion.div>
            ) : (
              <AskPanel
                key={screen.name}
                title={titles[screen.name]}
                text={renderText()}
                delay={screen.name === 'loading' ? 0.4 : 0}
              >
                {renderAnswer()}
              </AskPanel>
            )}
          </AnimatePresence>
        </main>
        <footer className='min-h-38.5 min-[761px]:min-h-23'>
          {screen.name === 'file' && <FileFooter {...screen} kind={hasFailed ? 'other' : kindOf(screen.file)} />}
        </footer>
      </div>
    </MotionConfig>
  );
}
