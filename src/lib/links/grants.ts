import 'server-only';

import { cookies } from 'next/headers';

import type { StoredFile } from '@/db/schema';
import { cookieFor } from '@/lib/auth/session';
import { hash, readSigned, sign } from '@/lib/server/secret';
import { LAST_OPEN_MS } from '@/lib/storage/cleanup';

type OpenGrant = { isLast: boolean };

const PASSWORD_LASTS_S = 60 * 60;
const OPEN_LASTS_S = LAST_OPEN_MS / 1000;

// Each browser that got past a password, or used one of the opens, holds a signed cookie for that file.
type Kind = 'password' | 'open';

function nameOf(kind: Kind, file: StoredFile) {
  return cookieFor(`${kind}-${file.id.slice(0, 13)}`);
}

async function give(kind: Kind, file: StoredFile, value: object, seconds: number) {
  const { name, options } = nameOf(kind, file);
  (await cookies()).set(name, sign(`${kind} ${file.id}`, value, seconds), { ...options, maxAge: seconds });
}

async function read<Value>(kind: Kind, file: StoredFile) {
  return readSigned<Value>(`${kind} ${file.id}`, (await cookies()).get(nameOf(kind, file).name)?.value);
}

export async function givePassword(file: StoredFile) {
  await give('password', file, { of: hash(file.sealedPassword!) }, PASSWORD_LASTS_S);
}

/** A new password ends what the old one opened. */
export async function hasPassword(file: StoredFile) {
  return (await read<{ of: string }>('password', file))?.of === hash(file.sealedPassword!);
}

export async function giveOpen(file: StoredFile, grant: OpenGrant) {
  await give('open', file, grant, OPEN_LASTS_S);
}

export async function readOpen(file: StoredFile) {
  return read<OpenGrant>('open', file);
}
