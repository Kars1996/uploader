import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { EmbedsView } from '@/components/features/embeds/embeds-view';
import { getViewer } from '@/lib/auth/viewer';
import { env } from '@/lib/env';

export const metadata: Metadata = { title: 'Embeds' };

export default async function EmbedsPage() {
  const viewer = await getViewer();
  if (!viewer) redirect('/');

  return (
    <>
      <h1 className='sr-only'>Embeds</h1>
      <main className='stack:grid stack:h-[calc(100svh-92px)] stack:min-h-175 stack:grid-cols-[minmax(0,560px)_minmax(0,1fr)] stack:max-[1101px]:grid-cols-2 stack:gap-7 stack:max-[1101px]:gap-5 stack:px-12 stack:pt-3.5 stack:pb-10 flex flex-col gap-4 px-4 pb-27.5'>
        <EmbedsView viewer={viewer} host={new URL(env.url).host} />
      </main>
    </>
  );
}
