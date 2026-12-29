import type { Metadata } from 'next';

import { AskView } from '@/components/features/ask/ask-view';
import { env } from '@/lib/env';
import { readAsk } from '@/lib/requests/ask';

export const metadata: Metadata = {
  title: { absolute: 'Send files' },
  description: null,
  robots: { index: false, follow: false }
};

export default async function AskPage({ params }: PageProps<'/ask/[code]'>) {
  const { code } = await params;

  return <AskView code={code} first={await readAsk(code)} host={new URL(env.url).host} canReport={Boolean(env.mail)} />;
}
