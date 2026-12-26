import Image from 'next/image';

import { endingOf } from '@/components/features/share/file-kind';
import { cn } from '@/lib/utils';

type ThumbProps = { name: string; picture: string | null; className?: string };

/** A small picture of a file, or the letters of its type. */
export function Thumb({ name, picture, className }: ThumbProps) {
  return (
    <span
      className={cn(
        'bg-control text-soft relative grid flex-none place-items-center overflow-hidden text-[13px] font-semibold',
        className
      )}
    >
      {endingOf(name)}
      {picture && <Image src={picture} alt='' fill unoptimized draggable={false} className='bg-control object-cover' />}
    </span>
  );
}
