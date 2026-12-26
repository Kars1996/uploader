import 'server-only';

import { randomBytes } from 'node:crypto';

import { eq } from 'drizzle-orm';

import { getDb } from '@/db/client';
import { settings, type Settings } from '@/db/schema';
import type { ChangeSettingsInput, SettingsAnswer } from '@/lib/contract';
import { env } from '@/lib/env';
import { Refused } from '@/lib/server/refused';
import { hash, seal, unseal } from '@/lib/server/secret';

function newKey() {
  const key = `up_${randomBytes(21).toString('base64url')}`;
  return { keyHash: hash(key), sealedKey: seal(key) };
}

export async function getSettings(personId: string): Promise<Settings> {
  const db = getDb();
  const [found] = await db.select().from(settings).where(eq(settings.personId, personId));
  if (found) return found;
  await db
    .insert(settings)
    .values({ personId, ...newKey() })
    .onConflictDoNothing();
  return getSettings(personId);
}

async function save(personId: string, change: Partial<Settings>) {
  await getSettings(personId);
  if (Object.keys(change).length) {
    await getDb().update(settings).set(change).where(eq(settings.personId, personId));
  }
}

export async function changeSettings(personId: string, change: ChangeSettingsInput) {
  if (change.domain && !env.domains.includes(change.domain)) throw new Refused('bad_request', 'Pick another domain.');
  await save(personId, change);
}

export async function replaceKey(personId: string) {
  await save(personId, newKey());
}

/** The host for new links. A domain that was taken away falls back to the app's own. */
export function hostOf(domain: string | null) {
  return domain && env.domains.includes(domain) ? domain : new URL(env.url).host;
}

export function originOf(domain: string | null) {
  const host = hostOf(domain);
  return host === new URL(env.url).host ? env.url : `https://${host}`;
}

export async function answerSettings(personId: string): Promise<SettingsAnswer> {
  const { removeLocation, copyLink, domain, linkStyle, sealedKey } = await getSettings(personId);
  const host = new URL(env.url).host;
  return {
    removeLocation,
    copyLink,
    domain: domain && env.domains.includes(domain) ? domain : null,
    linkStyle,
    key: unseal(sealedKey),
    domains: [host, ...env.domains.filter((other) => other !== host)]
  };
}
