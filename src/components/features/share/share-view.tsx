'use client';

import { useCallback, useState } from 'react';

import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { toast } from 'sonner';

import { Brand } from '@/components/global/brand';
import { KarsIdMark } from '@/components/global/kars-id-mark';
import { QuietRightClick } from '@/components/global/quiet-right-click';
import { Button } from '@/components/ui/button';
import { callApi } from '@/lib/api';
import type { LinkState } from '@/lib/contract';
import { readFileKey } from '@/lib/crypto/file-key';

import { AnswerForm } from './answer-form';
import { AskPanel } from './ask-panel';
import { kindOf } from './file-kind';
import { FileFooter } from './file-footer';
import { FileView } from './file-view';
import { keepKey, useLink, type Screen } from './use-link';

const TITLES: Record<Exclude<Screen['name'], 'file'>, string> = {
  gone: 'This file was deleted',
  password: 'This file has a password',
  signed_out: 'Only invited people can open this',
  not_invited: "This account isn't invited",
  ask_once: 'You can open this once',
  keyless: 'Part of the link is missing',
  failed: "The file didn't load",
  loading: 'Opening the file',
  decrypting: 'Decrypting on your device'
};

const BIG_ACTION = 'mt-2 text-[17px]';

type ShareViewProps = {
  code: string;
  first: LinkState;
  /** The app's address without `https://`, to show what a full link looks like. */
  host: string;
  canReport: boolean;
};

export function ShareView({ code, first, host, canReport }: ShareViewProps) {
  const { screen, open, tryKey, retry } = useLink(code, first);
  const [isOpening, setIsOpening] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [isReported, setIsReported] = useState(false);

  const showTile = useCallback(() => setHasFailed(true), []);

  function say(error: Error) {
    toast(error.message);
  }

  async function openOnce() {
    setIsOpening(true);
    await open().catch(say);
    setIsOpening(false);
  }

  async function report() {
    setIsReported(true);
    await callApi('POST', `/open/${code}/report`).then(
      () => toast('Report sent'),
      (error: Error) => {
        setIsReported(false);
        say(error);
      }
    );
  }

  async function answerKey(link: string) {
    if (!(await readFileKey(link.trim().split('#').at(-1)!))) {
      throw new Error('This link is cut off too. It needs the part after the #.');
    }
    await tryKey(link);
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
            Open the file
          </Button>
        );
      case 'keyless':
        return (
          <AnswerForm
            label='Full link'
            placeholder={`${host}/${code}#…`}
            type='text'
            problem={screen.isWrong ? 'This is the link of another file.' : undefined}
            onAnswer={answerKey}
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
            aria-label={TITLES[screen.name]}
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

  const texts: Partial<Record<Screen['name'], string>> = {
    not_invited: 'Only invited people can open this file.',
    ask_once: "It's deleted after that, so save it if you need it.",
    keyless: 'Paste the full link you were sent.'
  };

  return (
    <MotionConfig reducedMotion='user'>
      <QuietRightClick />
      <div className='grid h-svh min-h-150 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto]'>
        <header className='flex h-17 items-center gap-4.5 px-4 min-[761px]:h-20 min-[761px]:px-8'>
          <Brand />
          {canReport && screen.name !== 'gone' && (
            <Button
              look='bare'
              size='sm'
              className='ml-auto max-[761px]:h-11'
              disabled={isReported}
              onClick={() => void report()}
            >
              Report
            </Button>
          )}
        </header>
        <main className='grid min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]'>
          <h1 className='sr-only'>{screen.name === 'file' ? screen.file.name : 'A shared file'}</h1>
          <p role='status' className='sr-only'>
            {screen.name === 'file' ? 'The file is open' : TITLES[screen.name]}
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
                <FileView {...screen} kind={hasFailed ? 'other' : kindOf(screen.file)} onFail={showTile} />
              </motion.div>
            ) : (
              <AskPanel
                key={screen.name}
                title={TITLES[screen.name]}
                text={texts[screen.name]}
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
