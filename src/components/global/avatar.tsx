import Image from 'next/image';

import { cn } from '@/lib/utils';

const FACES_ACROSS = 16;

/** Picks one of the faces in `faces.png`, always the same one for a name. */
function faceOf(name: string) {
  let sum = 0;
  for (const letter of name) sum = (sum * 31 + letter.codePointAt(0)!) % (FACES_ACROSS * FACES_ACROSS);
  const column = sum % FACES_ACROSS;
  const row = Math.floor(sum / FACES_ACROSS);
  return `${(column * 100) / (FACES_ACROSS - 1)}% ${(row * 100) / (FACES_ACROSS - 1)}%`;
}

type AvatarProps = { name: string; picture: string | null; className?: string };

/** Someone's picture, or a pixel face when they have none. Set another size with `className`. */
export function Avatar({ name, picture, className }: AvatarProps) {
  const classes = cn('bg-raised block size-10 flex-none rounded-full object-cover', className);
  if (picture) return <Image src={picture} alt='' width={40} height={40} unoptimized className={classes} />;
  return (
    <span
      aria-hidden
      className={cn(classes, 'bg-[url(/brand/faces.png)] bg-size-[1600%_1600%] [image-rendering:pixelated]')}
      style={{ backgroundPosition: faceOf(name) }}
    />
  );
}
