import { Avatar } from '@/components/global/avatar';
import { Brand } from '@/components/global/brand';
import type { Viewer } from '@/lib/contract';
import { env } from '@/lib/env';

import { AppTabs } from './app-tabs';

export function AppHeader({ viewer }: { viewer: Viewer }) {
  const karsId = new URL('/dashboard', env.karsId.issuer ?? 'https://kars.bio');

  return (
    <header className='relative z-20 flex h-18 items-center gap-2 px-4 md:h-23 md:gap-4.5 md:px-12'>
      <Brand href='/files' />
      <AppTabs isAdmin={viewer.isAdmin} />
      <a
        href={karsId.href}
        aria-label='Your KARS ID'
        className='bg-surface ml-auto flex h-13 min-w-0 items-center gap-2.5 rounded-full px-1.5 font-medium md:pl-4.5'
      >
        <span className='hidden max-w-50 truncate md:block'>{viewer.username ?? viewer.name}</span>
        <Avatar name={viewer.username ?? viewer.name} picture={viewer.picture} />
      </a>
    </header>
  );
}
