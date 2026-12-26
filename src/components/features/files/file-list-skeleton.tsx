import { cn } from '@/lib/utils';

export const GRID =
  'grid grid-cols-2 content-start gap-2 pt-1 stack:grid-cols-[repeat(auto-fill,minmax(170px,1fr))] stack:gap-3.5';

const NAME_WIDTHS = ['w-28', 'w-40', 'w-24', 'w-32', 'w-44', 'w-28', 'w-48', 'w-24'];

type FileListSkeletonProps = { isGrid: boolean; count: number };

export function FileListSkeleton({ isGrid, count }: FileListSkeletonProps) {
  return (
    <div role='status' aria-label='Loading files' className={cn('animate-pulse', isGrid && GRID)}>
      {NAME_WIDTHS.slice(0, count).map((width, index) =>
        isGrid ? (
          <div key={index} className='flex flex-col gap-2.5 p-2 pb-3'>
            <span className='bg-raised aspect-[1.15] rounded-2xl' />
            <span className='flex h-5.5 items-center px-1.5'>
              <span className={cn('bg-raised h-3 max-w-full rounded-full', width)} />
            </span>
          </div>
        ) : (
          <div key={index} className='stack:h-16 stack:gap-4 stack:pl-3 mt-0.5 flex h-17 items-center gap-3 pl-1.5'>
            <span className='bg-raised h-11 w-13 flex-none rounded-xl' />
            <span className={cn('bg-raised h-3 rounded-full', width)} />
          </div>
        )
      )}
    </div>
  );
}
