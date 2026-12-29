import 'server-only';

import { eq } from 'drizzle-orm';
import type { Metadata } from 'next';
import { cache } from 'react';

import { getDb } from '@/db/client';
import { folders, type StoredFile } from '@/db/schema';
import type { Embed } from '@/lib/contract';
import { findLink } from '@/lib/links/state';
import { originOf } from '@/lib/people/settings';
import { servedAs } from '@/lib/storage/types';

import { embedOf } from './embeds';
import { fillEmbedText } from './fill';

// Discord does not show a larger picture.
const MOST_PICTURE_BYTES = 8 * 1024 * 1024;

const HIDDEN: Metadata = {
  title: { absolute: 'A shared file' },
  description: null,
  robots: { index: false, follow: false }
};

type Shown = { file: StoredFile; embed: Embed; text: (template: string) => string };

/** Finds how a link looks in a chat. Gives `null` when it must say nothing about the file. */
export const findEmbed = cache(async (code: string): Promise<Shown | null> => {
  const file = await findLink(code);
  const isPublic = file?.audience === 'anyone' && file.openLimit === null;
  if (!file || !isPublic || !file.embed || file.encrypted) return null;
  const [folder] = file.folderId
    ? await getDb().select({ name: folders.name }).from(folders).where(eq(folders.id, file.folderId))
    : [];
  const facts = { ...file, createdAt: file.createdAt.toISOString(), folder: folder?.name ?? null };
  return { file, embed: await embedOf(file), text: (template) => fillEmbedText(template, facts).trim() };
});

function pictureOf({ size, type, hasThumb, width, height }: StoredFile, raw: string) {
  if (!hasThumb) return null;
  const isSmall = size <= MOST_PICTURE_BYTES && type !== 'image/avif';
  return isSmall ? { url: raw, width: width!, height: height! } : { url: `${raw}?thumb` };
}

export async function describeLink(code: string): Promise<Metadata> {
  const shown = await findEmbed(code);
  if (!shown) {
    const isSecret = (await findLink(code))?.kind === 'secret';
    return isSecret ? { ...HIDDEN, title: { absolute: 'A shared secret' } } : HIDDEN;
  }
  const { file, embed, text } = shown;
  const origin = originOf(file.domain);
  const raw = `${origin}/raw/${file.code}`;
  const title = text(embed.title);
  const description = text(embed.text);
  const picture = embed.picture === 'none' ? null : pictureOf(file, raw);
  const isVideo = embed.picture !== 'none' && file.type.startsWith('video/') && servedAs(file.type).canShow;

  return {
    ...HIDDEN,
    openGraph: {
      url: `${origin}/${file.code}`,
      title,
      description,
      siteName: text(embed.site),
      images: picture ? [picture] : [],
      ...(isVideo
        ? {
            type: 'video.other',
            videos: [{ url: raw, type: file.type, width: file.width ?? 1280, height: file.height ?? 720 }]
          }
        : { type: 'website' })
    },
    twitter: { card: embed.picture === 'large' ? 'summary_large_image' : 'summary' },
    alternates: { types: { 'application/json+oembed': `${origin}/api/oembed/${file.code}` } }
  };
}
