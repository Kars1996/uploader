import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { ShareView } from '@/components/features/share/share-view';
import { describeLink, findEmbed } from '@/lib/embeds/tags';
import { env } from '@/lib/env';
import { findLink, getLinkState } from '@/lib/links/state';

export async function generateMetadata({ params }: PageProps<'/[code]'>): Promise<Metadata> {
  return describeLink((await params).code);
}

/** Discord colours the side of an embed with this. */
export async function generateViewport({ params }: PageProps<'/[code]'>): Promise<Viewport> {
  const shown = await findEmbed((await params).code);
  return { themeColor: shown?.embed.colour ?? '#0b0b0b', colorScheme: 'dark' };
}

async function isDiscord() {
  return (await headers()).get('user-agent')?.includes('Discordbot') ?? false;
}

export default async function SharePage({ params }: PageProps<'/[code]'>) {
  const { code } = await params;
  // With only the file, Discord shows it as if someone had posted it.
  if ((await isDiscord()) && (await findEmbed(code))?.embed.style === 'file') redirect(`/raw/${code}`);

  return (
    <ShareView
      code={code}
      kind={(await findLink(code))?.kind ?? 'file'}
      first={await getLinkState(code)}
      host={new URL(env.url).host}
      canReport={Boolean(env.mail)}
    />
  );
}
