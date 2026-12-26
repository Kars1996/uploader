import 'server-only';

import { eq } from 'drizzle-orm';

import { getDb } from '@/db/client';
import { people, settings } from '@/db/schema';
import { hash } from '@/lib/server/secret';

import { canUpload } from './uploaders';

/** Finds who an upload key belongs to, as long as they may still upload. */
export async function findUploaderByKey(key: string) {
  const [found] = await getDb()
    .select({ person: people })
    .from(settings)
    .innerJoin(people, eq(people.id, settings.personId))
    .where(eq(settings.keyHash, hash(key)));
  return found && (await canUpload(found.person)).canUpload ? found.person.id : null;
}
