import type { Metadata } from 'next';

import { SettingsView } from '@/components/features/settings/settings-view';
import { env } from '@/lib/env';

export const metadata: Metadata = { title: 'Settings' };

export default function SettingsPage() {
  return (
    <main className='stack:px-12 stack:pt-3.5 stack:pb-15 px-4 pb-27.5'>
      <h1 className='sr-only'>Settings</h1>
      <SettingsView appUrl={env.url} />
    </main>
  );
}
