import 'server-only';

import { cache } from 'react';

import type { Viewer } from '@/lib/contract';
import { canUpload } from '@/lib/people/uploaders';

import { findPerson } from './session';

type Account = Viewer & { canUpload: boolean };

/** Whoever is signed in, even without an invite to upload. */
export const getAccount = cache(async (): Promise<Account | null> => {
  const person = await findPerson();
  if (!person) return null;
  const { id, name, username, picture } = person;
  const access = await canUpload(person);
  return { id, name, username, picture, ...access };
});

/** Whoever is signed in and may upload. */
export async function getViewer(): Promise<Viewer | null> {
  const account = await getAccount();
  if (!account?.canUpload) return null;
  const { canUpload: _, ...viewer } = account;
  return viewer;
}
