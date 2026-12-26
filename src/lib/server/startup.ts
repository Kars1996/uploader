import 'server-only';

import path from 'node:path';

import { migrate } from 'drizzle-orm/postgres-js/migrator';

import { getDb } from '@/db/client';
import { removeEnded, removeLeftovers } from '@/lib/storage/cleanup';
import { prepareStorage } from '@/lib/storage/disk';

const MINUTE_MS = 60_000;

function repeat(work: () => Promise<void>, everyMs: number) {
  async function run() {
    await work().catch((error: unknown) => console.error('The cleanup failed.', error));
    setTimeout(run, everyMs).unref();
  }
  void run();
}

export async function startUploader() {
  await prepareStorage();
  await migrate(getDb(), { migrationsFolder: path.join(process.cwd(), 'src/db/migrations') });
  repeat(removeEnded, MINUTE_MS);
  repeat(removeLeftovers, 60 * MINUTE_MS);
}
