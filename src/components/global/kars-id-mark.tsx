import { cn } from '@/lib/utils';

/** The KARS ID name, for a button such as "Continue with KARS ID". */
export function KarsIdMark({ className }: { className?: string }) {
  return (
    <span className={cn('display-text inline-flex items-center gap-1.5 text-[18px]', className)}>
      KARS
      <span className='rounded-full px-1.75 py-0.75 text-[10px] tracking-[0.02em] shadow-[inset_0_0_0_1.5px_currentColor]'>
        ID
      </span>
    </span>
  );
}
