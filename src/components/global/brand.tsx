import Image from 'next/image';
import Link from 'next/link';

import icon from '@/app/icon.svg';

/** The icon and the name, as a link to the first page or to `href`. */
export function Brand({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className='display-text flex min-h-11 flex-none items-center gap-3 rounded-xl text-[22px]'>
      <Image src={icon} alt='' width={40} height={40} unoptimized />
      Uploader
    </Link>
  );
}
