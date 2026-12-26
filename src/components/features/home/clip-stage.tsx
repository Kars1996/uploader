'use client';

import { useEffect, useRef, useState } from 'react';

import { toast } from 'sonner';

import { cn } from '@/lib/utils';

import { Papers, RefusedPaper } from './papers';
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
  '[--closed:0.34] [--top:112px] [--u:min(0.86vw,calc((100svh-402px)/114))] stack:[--top:12svh] stack:[--u:min(0.6svh,0.375vw)] stack:short:[--u:0.58svh]';
const CLIP_ONLY =
  '[--closed:0.22] [--top:17svh] [--u:min(0.72svh,1.5vw)] stack:[--top:20svh] stack:[--u:min(0.92svh,0.7vw)]';

const CLIP =
  'pointer-events-none absolute -top-22 -left-50 size-100 transition-transform duration-1100 ease-open group-data-[open=false]/stage:translate-y-[calc(50svh-var(--top)-29*var(--u))] group-data-[open=false]/stage:scale-(--closed)';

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
      toast('You need an invite to upload', { id: 'refused' });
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
        hasPapers ? WITH_PAPERS : CLIP_ONLY
      )}
    >
      <div
        aria-hidden
        className='ease-open stack:rounded-[44px] stack:inset-3 absolute inset-2 rounded-[36px] bg-[radial-gradient(120%_62%_at_50%_112%,#2f6bffb8,#2f6bff4d_42%,#2f6bff14_66%,#2f6bff00_82%),linear-gradient(#131318,#0b0b0e)] shadow-[inset_0_0_0_1px_#ffffff14,inset_0_-1px_1px_#b9dcff,inset_0_-5px_12px_#7fb0ff8c,inset_0_-18px_60px_#2f6bff4d] transition-[inset,border-radius] duration-1100 group-data-[open=false]/stage:inset-[calc(50svh-92px)_calc(50vw-92px)] group-data-[open=false]/stage:rounded-[52px]'
      />
      {/* Every size inside is in units of the drawing. */}
      <div
        aria-hidden
        className='ease-spring pointer-events-none absolute top-(--top) left-1/2 size-0 origin-[0_calc(4*var(--u))] rotate-(--sway) transition-[rotate] duration-1200 select-none [--spacing:var(--u)]'
      >
        <div className={cn(CLIP, 'z-0', isShaking && 'animate-clip-shake')}>
          <WireClip part='whole' className='size-full overflow-visible' />
        </div>
        <Papers turn={turn} />
        <RefusedPaper state={dragged} />
        <div className={cn(CLIP, 'z-9', isShaking && 'animate-clip-shake', turn < 0 && 'opacity-0')}>
          <WireClip
            key={turn}
            part='front'
            className={cn(
              'size-full origin-[50%_34%] overflow-visible drop-shadow-[0_calc(1.6*var(--u))_calc(1.5*var(--u))_#0009]',
              turn >= 0 && 'animate-clip-lift'
            )}
          />
        </div>
      </div>
      {children}
    </div>
  );
}
