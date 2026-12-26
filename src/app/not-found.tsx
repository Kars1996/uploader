import type { Metadata } from 'next';
import Link from 'next/link';

import { Brand } from '@/components/global/brand';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Nothing here' };

export default function NotFound() {
  return (
    <div className='grid h-svh grid-rows-[auto_1fr] pb-23'>
      <header className='flex h-17 items-center px-4 md:h-20 md:px-8'>
        <Brand />
      </header>
      <main className='flex flex-col items-center justify-center gap-6 px-4 text-center'>
        <h1 className='display-text text-[38px] md:text-[44px]'>There is nothing here</h1>
        <Button asChild look='solid' size='lg' className='text-[17px]'>
          <Link href='/'>Go to the first page</Link>
        </Button>
      </main>
    </div>
  );
}
