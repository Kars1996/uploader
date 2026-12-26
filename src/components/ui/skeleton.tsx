import { cn } from '@/lib/utils';

/** Holds the place of something that loads. Give it the size of the real thing. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn('bg-on block flex-none animate-pulse rounded-full', className)} />;
}
