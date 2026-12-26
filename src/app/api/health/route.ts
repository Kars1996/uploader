import { sql } from 'drizzle-orm';

import { getDb } from '@/db/client';
import { answerWith } from '@/lib/server/route';

export const dynamic = 'force-dynamic';

export const GET = answerWith(async () => {
  await getDb().execute(sql`select 1`);
  return { ok: true };
});
