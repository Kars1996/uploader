import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { AdminView } from '@/components/features/admin/admin-view';
import { getViewer } from '@/lib/auth/viewer';

export const metadata: Metadata = { title: 'Admin' };

export default async function AdminPage() {
  const viewer = await getViewer();
  if (!viewer?.isAdmin) notFound();

  return (
    <main className='stack:px-12 stack:pt-3.5 stack:pb-15 px-4 pb-27.5'>
      <h1 className='sr-only'>Admin</h1>
      <AdminView />
    </main>
  );
}
