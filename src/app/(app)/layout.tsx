import { redirect } from 'next/navigation';

import { FilesProvider } from '@/components/features/files/files-provider';
import { AppHeader } from '@/components/global/app-header';
import { QueryProvider } from '@/components/global/query-provider';
import { QuietRightClick } from '@/components/global/quiet-right-click';
import { getViewer } from '@/lib/auth/viewer';

export default async function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const viewer = await getViewer();
  if (!viewer) redirect('/');

  return (
    <QueryProvider>
      <FilesProvider>
        <QuietRightClick />
        <AppHeader viewer={viewer} />
        {children}
      </FilesProvider>
    </QueryProvider>
  );
}
