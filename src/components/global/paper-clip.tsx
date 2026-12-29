import { cn } from '@/lib/utils';

export const CLIP_WIRE = 'M65 40v18a15 15 0 0 1-30 0V36a7.5 7.5 0 0 1 15 0V56';

/** A paper clip in one flat colour, the one of the text. */
export function PaperClip({ className }: { className?: string }) {
  return (
    <svg
      viewBox='28 22 44 56'
      aria-hidden
      className={cn('pointer-events-none overflow-visible fill-none stroke-current', className)}
    >
      <path d={CLIP_WIRE} strokeWidth='7' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  );
}
