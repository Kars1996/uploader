import Image from 'next/image';

import { cn } from '@/lib/utils';

/** Where a paper is: below the screen, in one of the three places in the clip, or fading out behind them. */
const PLACES = {
  below: 'invisible z-4 translate-y-[105svh] rotate-9 transition-none',
  top: 'z-4 -rotate-[1.2deg] ease-[cubic-bezier(.16,1.02,.3,1)]',
  second: 'z-3 translate-x-2 translate-y-[calc(0.6*var(--u))] rotate-[4.4deg] brightness-[0.86]',
  third: 'z-2 translate-x-[calc(-2.4*var(--u))] translate-y-1 -rotate-[6.4deg] brightness-[0.72]',
  behind: 'z-1 -rotate-[6.4deg] opacity-0'
};

const IN_CLIP = ['top', 'second', 'third', 'behind'] as const;

const PAPER =
  'absolute -left-41 top-14 h-98 w-82 origin-top overflow-hidden transition-[translate,rotate,filter,opacity] [transition-duration:1.15s,1.15s,0.6s,0.5s] ease-spring rounded-[calc(3.4*var(--u))] bg-[#16161a] shadow-[0_calc(2.4*var(--u))_calc(7*var(--u))_#0a1f7a47,0_1px_3px_#0a1f7a33]';

function Photo({ name }: { name: string }) {
  return (
    <Image
      src={`/home/${name}.jpg`}
      alt=''
      fill
      loading='eager'
      sizes='(max-width: 900px) 72vw, 32vw'
      className='object-cover'
    />
  );
}

function Command() {
  return (
    <pre className='size-full bg-[#0b1640] px-6 pt-48 font-mono text-[calc(2.9*var(--u))] leading-[1.75] font-medium text-[#8fa3e6] [&_b]:font-medium [&_b]:text-[#8fb6ff] [&_em]:text-[#eef3ff] [&_em]:not-italic'>
      <b>curl</b> <em>-F file=@photo.jpg</em> {'\\\n  '}-H <em>&quot;Key: $KEY&quot;</em> {'\\\n  '}
      <em>uploader.kars.bio/up</em>
      {'\n\n'}
      <b>{'{'}</b>
      {'\n  '}&quot;link&quot;: <em>&quot;/k7fq&quot;</em>
      {'\n'}
      <b>{'}'}</b>
    </pre>
  );
}

const LINE_WIDTHS = ['w-[92%]', 'w-full', 'w-[62%]', 'w-[92%]', 'w-full', 'w-[62%]'];

function Quote() {
  return (
    <div className='text-paper-ink size-full bg-white px-8 pt-50'>
      <p className='display-text mb-5 text-[calc(8*var(--u))]'>Quote</p>
      {LINE_WIDTHS.map((width, index) => (
        <div
          key={index}
          className={cn('mt-[calc(2.6*var(--u))] h-[calc(1.7*var(--u))] rounded-full bg-[#cdd6ee]', width)}
        />
      ))}
    </div>
  );
}

function Film() {
  return (
    <>
      <Photo name='revuelto' />
      <div className='absolute inset-0 bg-linear-to-b from-transparent from-62% to-black/73' />
      <div className='absolute inset-x-6 bottom-6 h-[calc(1.1*var(--u))] rounded-full bg-linear-to-r from-white from-38% to-white/30 to-38%' />
    </>
  );
}

const PAPERS = [
  { name: 'monaco', content: <Photo name='monaco' /> },
  { name: 'command', content: <Command /> },
  { name: 'gallery', content: <Photo name='whispering-gallery' /> },
  { name: 'quote', content: <Quote /> },
  { name: 'film', content: <Film /> },
  { name: 'pauls', content: <Photo name='pauls' /> }
];

/** `turn` counts the papers that went into the clip, from 0. Before the first it is -1. */
export function Papers({ turn }: { turn: number }) {
  return PAPERS.map((paper, index) => {
    const age = turn - index;
    const place = age < 0 ? 'below' : (IN_CLIP[age % PAPERS.length] ?? 'below');
    return (
      <div key={paper.name} className={cn(PAPER, PLACES[place])}>
        {paper.content}
      </div>
    );
  });
}

/** The paper that follows a file someone drags over the page. The clip does not take it. */
export function RefusedPaper({ state }: { state: 'away' | 'near' | 'refused' }) {
  return (
    <div
      className={cn(
        PAPER,
        'z-6 bg-linear-[#e4ebff,#cfdbff]',
        state === 'away' && PLACES.below,
        state === 'near' && 'translate-y-74 rotate-3',
        state === 'refused' && 'animate-paper-refused transition-none'
      )}
    />
  );
}
