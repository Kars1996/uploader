import type { Metadata } from 'next';
import { cookies } from 'next/headers';

import { FilesScreen } from '@/components/features/files/files-screen';
import { NEW_UPLOADS_COOKIE, VIEW_COOKIE } from '@/components/features/files/new-upload-settings';

export const metadata: Metadata = { title: 'Files' };

export default async function FilesPage() {
  const kept = await cookies();

  return (
    <FilesScreen
      initialView={kept.get(VIEW_COOKIE)?.value === 'grid' ? 'grid' : 'list'}
      initialNewUploads={kept.get(NEW_UPLOADS_COOKIE)?.value ?? ''}
    />
  );
}
