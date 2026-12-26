import 'server-only';

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import { env } from '@/lib/env';

import * as schema from './schema';

function connect() {
  return drizzle(postgres(env.databaseUrl, { onnotice() {} }), { schema });
}

type Db = ReturnType<typeof connect>;

// Development reloads modules, and each reload would open more connections.
const kept = globalThis as typeof globalThis & { uploaderDb?: Db };

export function getDb(): Db {
  return (kept.uploaderDb ??= connect());
}
