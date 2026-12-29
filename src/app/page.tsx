/* oxlint-disable next/no-html-link-for-pages -- /login is a route handler that leads to KARS ID, so it needs a plain <a>. */
import { redirect } from 'next/navigation';

import { FaGithub } from 'react-icons/fa6';

import { ClipStage } from '@/components/features/home/clip-stage';
import { SignInProblem } from '@/components/features/home/sign-in-problem';
import { KarsIdMark } from '@/components/global/kars-id-mark';
import { QuietRightClick } from '@/components/global/quiet-right-click';
import { Button } from '@/components/ui/button';
import { getAccount } from '@/lib/auth/viewer';

const ASK_FOR_INVITE = 'https://kars.bio/contact';
const SOURCE_CODE = 'https://github.com/Kars1996/uploader';

const ACTION =
  'h-14 flex-1 px-3 text-[17px] font-semibold focus-visible:outline-paper-blue max-[481px]:h-13 max-[481px]:flex-none stack:flex-none stack:px-6';
const QUIET_ACTION = `${ACTION} bg-paper-blue/10 hover:bg-paper-blue/18`;
const MAIN_ACTION = `${ACTION} bg-paper-blue text-white hover:bg-[#0b2fd0]`;

export default async function HomePage({ searchParams }: PageProps<'/'>) {
  const [account, { error }] = await Promise.all([getAccount(), searchParams]);
  if (account?.canUpload) redirect('/files');

  return (
    <ClipStage hasPapers={!account}>
      <QuietRightClick />
      {typeof error === 'string' && <SignInProblem error={error} />}
      <header className='reveal stack:inset-x-3 stack:top-3 stack:h-22 stack:px-8 absolute inset-x-2 top-2 z-12 flex h-18 items-center justify-between pr-3 pl-5 text-white'>
        <span className='display-text flex items-baseline gap-3 text-[21px] md:text-[22px]'>
          Uploader
          <a
            href='https://kars.bio'
            className='ml-1 rounded font-sans text-[0.8em] font-medium tracking-normal text-white/80 transition-colors duration-200 hover:text-white'
          >
            by Kars
          </a>
        </span>
        <a
          href={SOURCE_CODE}
          aria-label='Source code on GitHub'
          className='grid size-12 place-items-center rounded-full text-[22px] transition-colors duration-250 hover:bg-white/14'
        >
          <FaGithub />
        </a>
      </header>
      <main className='stack:right-auto stack:bottom-11 stack:left-11 stack:w-[min(38vw,520px)] stack:gap-8 text-paper-ink pointer-events-none absolute inset-x-7 bottom-8 z-12 flex flex-col gap-5 *:pointer-events-auto'>
        <h1 className='reveal display-text stack:text-[clamp(38px,5.6vw,84px)] stack:short:text-[40px] text-[clamp(40px,11.4vw,60px)] leading-[0.94] tracking-[-0.055em] text-balance'>
          {account ? "This account isn't invited" : 'Invite only file uploader'}
        </h1>
        <div className='reveal flex gap-2 max-[481px]:flex-col-reverse'>
          <Button asChild className={QUIET_ACTION}>
            {account ? (
              <a href='/login?to=&other'>Use another account</a>
            ) : (
              <a href={ASK_FOR_INVITE}>Ask for an invite</a>
            )}
          </Button>
          <Button asChild className={MAIN_ACTION}>
            {account ? (
              <a href={ASK_FOR_INVITE}>Ask for an invite</a>
            ) : (
              <a href='/login'>
                Continue with <KarsIdMark className='gap-1.25 text-[17px]' />
              </a>
            )}
          </Button>
        </div>
      </main>
    </ClipStage>
  );
}
