import Image from 'next/image';

import { cn } from '@/lib/utils';

type ThumbProps = { label: string; picture: string | null; className?: string };

/** A small picture of a file, or a few letters about it. */
export function Thumb({ label, picture, className }: ThumbProps) {
  return (
    <span
      className={cn(
        'bg-control text-soft relative grid flex-none place-items-center overflow-hidden text-[13px] font-semibold',
        className
      )}
    >
      {label}
      {picture && <Image src={picture} alt='' fill unoptimized draggable={false} className='bg-control object-cover' />}
    </span>
  );
}
