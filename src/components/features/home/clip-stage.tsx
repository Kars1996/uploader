'use client';

import { useEffect, useRef, useState } from 'react';

import { toast } from 'sonner';

import { cn } from '@/lib/utils';

import { Papers, RefusedPaper } from './papers';
import { TOAST_ON_PAPER } from './toast-look';
import { WireClip } from './wire-clip';

const OPEN_AFTER = 500;
const FIRST_PAPER_AFTER = 950;
/** The first three papers come fast. After that, each one gets time to be seen. */
const FAST_TURN = 420;
const SLOW_TURN = 2900;
const LAST_FAST_PAPER = 2;

const HIT_AFTER = 230;
const FALLEN_AFTER = 1150;

// `--u` is one unit of the drawing, so the clip and the papers scale as one.
const WITH_PAPERS =
  '[--top:112px] [--u:min(0.86vw,calc((100svh-402px)/114))] [--edge:max(36%,88px+19.1vw)] [--split:36%] stack:[--top:12svh] stack:[--u:min(0.6svh,0.375vw)] stack:short:[--u:0.58svh] stack:[--edge:max(33.5%,108px+12.7vw)]';
const CLIP_ONLY =
  '[--top:17svh] [--u:min(0.72svh,1.5vw)] [--edge:max(39%,88px+19.1vw)] [--split:41%] [--lean:8deg] stack:[--top:20svh] stack:[--u:min(0.92svh,0.7vw)] stack:[--edge:max(43%,108px+12.7vw)] stack:[--split:40.5%]';

// `--corner` and `--edge` place the top right corner of the sheet. The `max()` keeps the raised left side under the header.
// `--split` is where the clip turns from white to blue.
const OPENED = '[--center:50vw] [--corner:136%] [--tilt:8deg] stack:[--center:61vw] stack:[--corner:90.5%]';
const CLOSED =
  'data-[open=false]:[--corner:86%] data-[open=false]:[--edge:52.5%] data-[open=false]:[--split:45.5%] data-[open=false]:[--tilt:14deg]';

const CLIP =
  'pointer-events-none absolute -top-22 -left-50 size-100 rotate-(--lean,0deg) transition-[translate,rotate,scale] duration-1100 ease-open group-data-[open=false]/stage:translate-x-[calc(49.2vw+1px-var(--center))] group-data-[open=false]/stage:translate-y-[calc(50.4svh-var(--top)-28*var(--u))] group-data-[open=false]/stage:rotate-13 group-data-[open=false]/stage:scale-[calc(2.62px/var(--u))]';
const CLIP_PART = 'absolute inset-0 size-full overflow-visible transition-[clip-path] duration-1100 ease-open';

function wantsStill() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hasFiles(data: DataTransfer | null) {
  return Boolean(data?.types.includes('Files'));
}

type ClipStageProps = {
  /** Without papers, only the clip opens. */
  hasPapers: boolean;
  children: React.ReactNode;
};

export function ClipStage({ hasPapers, children }: ClipStageProps) {
  const stage = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [turn, setTurn] = useState(-1);
  const [dragged, setDragged] = useState<'away' | 'near' | 'refused'>('away');
  const [isShaking, setIsShaking] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    function takeNext(next: number) {
      setTurn(next);
      timer = setTimeout(() => takeNext(next + 1), next < LAST_FAST_PAPER ? FAST_TURN : SLOW_TURN);
    }

    function open() {
      setIsOpen(true);
      if (!hasPapers) return;
      if (wantsStill()) setTurn(LAST_FAST_PAPER);
      else timer = setTimeout(() => takeNext(0), FIRST_PAPER_AFTER);
    }

    timer = setTimeout(open, wantsStill() ? 0 : OPEN_AFTER);
    return () => clearTimeout(timer);
  }, [hasPapers]);

  useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = [];

    function later(change: () => void, after: number) {
      timers.push(setTimeout(change, after));
    }

    function reset() {
      timers.forEach(clearTimeout);
      timers = [];
    }

    function refuse() {
      reset();
      toast('You need an invite to upload', { id: 'refused', className: TOAST_ON_PAPER });
      setIsShaking(false);
      if (wantsStill()) return setDragged('away');
      setDragged('refused');
      later(() => setIsShaking(true), HIT_AFTER);
      later(() => {
        setDragged('away');
        setIsShaking(false);
      }, FALLEN_AFTER);
    }

    function dragOver(event: DragEvent) {
      if (!hasFiles(event.dataTransfer)) return;
      event.preventDefault();
      setDragged((state) => (state === 'away' ? 'near' : state));
      reset();
      later(() => setDragged('away'), 400);
    }

    function drop(event: DragEvent) {
      if (!hasFiles(event.dataTransfer)) return;
      event.preventDefault();
      refuse();
    }

    function paste(event: ClipboardEvent) {
      if (event.clipboardData?.files.length) refuse();
    }

    addEventListener('dragover', dragOver);
    addEventListener('drop', drop);
    addEventListener('paste', paste);
    return () => {
      reset();
      removeEventListener('dragover', dragOver);
      removeEventListener('drop', drop);
      removeEventListener('paste', paste);
    };
  }, []);

  function sway(event: React.PointerEvent) {
    if (event.pointerType === 'touch' || wantsStill()) return;
    const angle = (event.clientX / innerWidth - 0.5) * -5;
    stage.current?.style.setProperty('--sway', `${angle.toFixed(2)}deg`);
  }

  return (
    <div
      ref={stage}
      data-open={isOpen}
      onPointerMove={sway}
      className={cn(
        'group/stage relative isolate h-svh min-h-140 overflow-hidden bg-[#050506]',
        OPENED,
        hasPapers ? WITH_PAPERS : CLIP_ONLY,
        CLOSED
      )}
    >
      <div
        aria-hidden
        className='ease-open stack:rounded-[44px] stack:inset-3 absolute inset-2 overflow-hidden rounded-[36px] bg-linear-[168deg,#0b2fe0,#1c50f6_46%,#5b93ff] transition-[inset,border-radius] duration-1100 group-data-[open=false]/stage:inset-[calc(50svh-92px)_calc(50vw-92px)] group-data-[open=false]/stage:rounded-[46px]'
      >
        <div className='ease-open absolute top-(--edge) right-[calc(100%-var(--corner))] size-650 origin-top-right rotate-(--tilt) rounded-tr-[64px] bg-linear-[#fff,#f3f6ff_18%,#dfe8ff_60%] shadow-[0_-2px_50px_#0a1f9a4d,0_0_5px_#0a1f9a33] transition-[top,right,rotate,border-radius] duration-1100 group-data-[open=false]/stage:rounded-tr-[14px]' />
      </div>
      {/* Every size inside is in units of the drawing. */}
      <div
        aria-hidden
        className='ease-spring pointer-events-none absolute top-(--top) left-(--center) size-0 origin-[0_calc(4*var(--u))] rotate-(--sway) transition-[rotate] duration-1200 select-none [--spacing:var(--u)]'
      >
        <div className={cn(CLIP, 'z-0', isShaking && 'animate-clip-shake')}>
          <WireClip part='whole' tone='white' className='size-full overflow-visible' />
        </div>
        <Papers turn={turn} />
        <RefusedPaper state={dragged} />
        <div className={cn(CLIP, 'z-9', isShaking && 'animate-clip-shake')}>
          <div key={turn} className={cn('size-full origin-[50%_34%]', turn >= 0 && 'animate-clip-lift')}>
            <WireClip
              part='front'
              tone='white'
              className={cn(CLIP_PART, '[clip-path:inset(-10%_-10%_calc(100%-var(--split))_-10%)]')}
            />
            <div className='absolute inset-0 drop-shadow-[0_calc(1.2*var(--u))_calc(1.3*var(--u))_#0a1a6666]'>
              <WireClip
                part='front'
                tone='blue'
                className={cn(CLIP_PART, '[clip-path:inset(var(--split)_-10%_-10%_-10%)]')}
              />
            </div>
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}
