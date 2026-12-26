'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { FaExpand, FaPause, FaPlay, FaVolumeHigh, FaVolumeXmark } from 'react-icons/fa6';

import { RoundButton } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';

const JUMP_S = 5;
const HIDE_AFTER_MS = 2500;

const ROUND = 'bg-transparent hover:bg-white/10';

function formatTime(seconds: number) {
  const whole = Math.floor(seconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = String(whole % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
}

type IPhoneVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

type MediaPlayerProps = {
  kind: 'video' | 'audio';
  address: string;
  /** The end of the file's name, to show for sound. */
  ending: string;
  onFail: () => void;
  /** Whether the keys work from anywhere on the page, or only from inside the player. */
  hasPageKeys?: boolean;
};

export function MediaPlayer({ kind, address, ending, onFail, hasPageKeys = true }: MediaPlayerProps) {
  const box = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isIdle, setIsIdle] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const idleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const togglePlay = useCallback(() => {
    if (!media.current) return;
    // A browser can refuse to play, and the button then still says Play.
    if (media.current.paused) media.current.play().catch(() => {});
    else media.current.pause();
  }, []);

  const toggleSound = useCallback(() => {
    if (media.current) media.current.muted = !media.current.muted;
  }, []);

  const toggleFull = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (box.current?.requestFullscreen) void box.current.requestFullscreen();
    else (media.current as IPhoneVideo | null)?.webkitEnterFullscreen?.();
  }, []);

  const goTo = useCallback((seconds: number) => {
    const { current } = media;
    if (!current || !Number.isFinite(current.duration)) return;
    current.currentTime = Math.min(Math.max(seconds, 0), current.duration);
    setTime(current.currentTime);
  }, []);

  const showLength = useCallback(() => {
    const duration = media.current?.duration ?? 0;
    // A recording made in a browser does not know its own length.
    setLength(Number.isFinite(duration) ? duration : 0);
  }, []);

  const stayAwake = useCallback(() => {
    clearTimeout(idleTimer.current);
    setIsIdle(false);
    idleTimer.current = setTimeout(() => setIsIdle(true), HIDE_AFTER_MS);
  }, []);

  useEffect(() => () => clearTimeout(idleTimer.current), []);

  useEffect(() => {
    // The server sent the element, so it can be ready, or have failed, before this code runs.
    if (media.current?.error) onFail();
    else if (media.current && media.current.readyState > 0) showLength();
  }, [onFail, showLength]);

  useEffect(() => {
    if (!isPlaying) return;
    let frame = requestAnimationFrame(function follow() {
      if (media.current) setTime(media.current.currentTime);
      frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  }, [isPlaying]);

  useEffect(() => {
    const jump = (by: number) => () => goTo((media.current?.currentTime ?? 0) + by);
    const keys: Record<string, () => void> = {
      ' ': togglePlay,
      k: togglePlay,
      m: toggleSound,
      ArrowLeft: jump(-JUMP_S),
      ArrowRight: jump(JUMP_S),
      ...(kind === 'video' && { f: toggleFull })
    };

    function press(event: KeyboardEvent) {
      const action = keys[event.key];
      if (!action || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as Element;
      if (!hasPageKeys && !box.current?.contains(target)) return;
      if (target.closest('[role=menu]') || (event.key === ' ' && target.closest('button, a'))) return;
      event.preventDefault();
      event.stopPropagation();
      stayAwake();
      action();
    }

    // First in line, because the slider would move in its own small steps.
    addEventListener('keydown', press, { capture: true });
    return () => removeEventListener('keydown', press, { capture: true });
  }, [goTo, hasPageKeys, kind, stayAwake, toggleFull, togglePlay, toggleSound]);

  const events = {
    src: address,
    preload: 'metadata',
    onLoadedMetadata: showLength,
    onDurationChange: showLength,
    onPlay: () => setIsPlaying(true),
    onPause: () => setIsPlaying(false),
    onTimeUpdate: () => setTime(media.current!.currentTime),
    onVolumeChange: () => setIsMuted(media.current!.muted),
    onError: onFail
  };
  const isHidden = kind === 'video' && isPlaying && isIdle;
  const says = length ? `${formatTime(time)} / ${formatTime(length)}` : formatTime(time);

  return (
    <div
      ref={box}
      onPointerMove={stayAwake}
      onFocus={stayAwake}
      className={cn('bg-panel relative size-full', isHidden && 'cursor-none')}
    >
      {kind === 'video' ? (
        <video ref={media} {...events} playsInline onClick={togglePlay} className='size-full object-contain' />
      ) : (
        <>
          <audio ref={media} {...events} />
          <div className='text-dim display-text grid size-full place-items-center pb-16 text-[64px]'>{ending}</div>
        </>
      )}
      <div
        className={cn(
          'absolute inset-x-3 bottom-3 mx-auto flex max-w-180 items-center gap-1 rounded-full bg-[#161618e6] p-1.5 transition-opacity duration-300 min-[761px]:bottom-5',
          isHidden && 'pointer-events-none opacity-0'
        )}
      >
        <RoundButton label={isPlaying ? 'Pause' : 'Play'} className={ROUND} onClick={togglePlay}>
          {isPlaying ? <FaPause /> : <FaPlay className='ml-0.5' />}
        </RoundButton>
        <Slider
          label='Position'
          says={says}
          value={time}
          max={length || 1}
          step={0.1}
          disabled={!length}
          onChange={goTo}
        />
        <span className='text-soft mx-2.5 text-[15px] whitespace-nowrap tabular-nums'>{says}</span>
        <RoundButton label={isMuted ? 'Turn sound on' : 'Turn sound off'} className={ROUND} onClick={toggleSound}>
          {isMuted ? <FaVolumeXmark /> : <FaVolumeHigh />}
        </RoundButton>
        {kind === 'video' && (
          <RoundButton label='Full screen' className={ROUND} onClick={toggleFull}>
            <FaExpand />
          </RoundButton>
        )}
      </div>
    </div>
  );
}
