import 'server-only';

import { and, eq, isNull, or } from 'drizzle-orm';

import { getDb } from '@/db/client';
import { embeds, people, type StoredEmbed, type StoredFile } from '@/db/schema';
import type { Embed, Embeds } from '@/lib/contract';
import { env } from '@/lib/env';
import { checkFolder } from '@/lib/files/change';

function strip({ style, site, author, title, text, picture, colour }: StoredEmbed): Embed {
  return { style, site, author, title, text, picture, colour };
}

async function defaultEmbed(personId: string): Promise<Embed> {
  const [person] = await getDb().select().from(people).where(eq(people.id, personId));
  return {
    style: 'card',
    site: new URL(env.url).host,
    author: person?.username ?? person?.name ?? '',
    title: '{name}',
    text: '{size}, uploaded {date}',
    picture: 'large',
    colour: '#3f7bff'
  };
}

export async function getEmbeds(personId: string): Promise<Embeds> {
  const rows = await getDb().select().from(embeds).where(eq(embeds.personId, personId));
  const all = rows.find((row) => !row.folderId);
  return {
    all: all ? strip(all) : await defaultEmbed(personId),
    folders: rows.flatMap((row) => (row.folderId ? [{ folderId: row.folderId, embed: strip(row) }] : []))
  };
}

export async function saveEmbed(personId: string, folderId: string | null, embed: Embed) {
  await checkFolder(personId, folderId);
  await getDb()
    .insert(embeds)
    .values({ personId, folderId, ...embed })
    .onConflictDoUpdate({ target: [embeds.personId, embeds.folderId], set: embed });
}

export async function removeEmbed(personId: string, folderId: string) {
  await getDb()
    .delete(embeds)
    .where(and(eq(embeds.personId, personId), eq(embeds.folderId, folderId)));
}

/** The embed of the file's folder, or else the one for all files. */
export async function embedOf({ personId, folderId }: StoredFile): Promise<Embed> {
  const rows = await getDb()
    .select()
    .from(embeds)
    .where(
      and(
        eq(embeds.personId, personId),
        or(isNull(embeds.folderId), folderId ? eq(embeds.folderId, folderId) : undefined)
      )
    );
  const found = rows.find((row) => row.folderId) ?? rows[0];
  return found ? strip(found) : defaultEmbed(personId);
}
