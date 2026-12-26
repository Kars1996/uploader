import { cn } from '@/lib/utils';

type ProgressBarProps = { label: string; done: number; className?: string };

export function ProgressBar({ label, done, className }: ProgressBarProps) {
  return (
    <span
      role='progressbar'
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(done * 100)}
      title={label}
      className={cn('bg-on relative block h-1.5 overflow-hidden rounded-full', className)}
    >
      <span
        style={{ scale: `${done} 1` }}
        className='bg-ink absolute inset-0 origin-left rounded-full transition-[scale] duration-250 ease-linear'
      />
    </span>
  );
}
