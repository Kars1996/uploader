import 'server-only';

import type { Person } from '@/db/schema';
import { env } from '@/lib/env';

/** The owner is always one, so nobody can lock them out from KARS ID. */
export function isAdmin(person: Pick<Person, 'email' | 'isAdmin'>) {
  return person.isAdmin || person.email === env.owner;
}
