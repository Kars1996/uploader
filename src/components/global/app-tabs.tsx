'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/files', name: 'Files' },
  { href: '/embeds', name: 'Embeds' },
  { href: '/settings', name: 'Settings' }
];
const ADMIN_TAB = { href: '/admin', name: 'Admin' };

/** The tabs next to the name, or at the bottom of a phone. */
export function AppTabs({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const tabs = isAdmin ? [...TABS, ADMIN_TAB] : TABS;

  return (
    <nav
      aria-label='Main'
      className='bg-raised md:bg-surface fixed bottom-4 left-1/2 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-0.5 rounded-full p-1.25 shadow-[0_12px_40px_#000c] md:static md:ml-4.5 md:translate-x-0 md:shadow-none'
    >
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={pathname.startsWith(tab.href) ? 'page' : undefined}
          className='text-dim hover:text-ink aria-[current]:bg-on aria-[current]:text-ink flex h-10.5 flex-none items-center rounded-full px-3.5 font-medium transition-colors duration-250 md:px-4.5'
        >
          {tab.name}
        </Link>
      ))}
    </nav>
  );
}
