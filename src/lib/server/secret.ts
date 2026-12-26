import 'server-only';

import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { env } from '@/lib/env';

type Use = 'seal' | 'sign' | 'hash';

const NONCE_SIZE = 12;
const TAG_SIZE = 16;
const keys = new Map<Use, Buffer>();

/** Without `UPLOADER_SECRET`, one is made the first time and kept next to the files. */
function readSecret() {
  if (env.secret) return env.secret;
  const place = path.join(env.dataDir, 'secret');
  mkdirSync(env.dataDir, { recursive: true });
  try {
    writeFileSync(place, randomBytes(32).toString('base64url'), { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
  return readFileSync(place, 'utf8').trim();
}

function keyFor(use: Use) {
  const known = keys.get(use);
  if (known) return known;
  const key = Buffer.from(hkdfSync('sha256', readSecret(), '', `uploader ${use}`, 32));
  keys.set(use, key);
  return key;
}

/** Encrypts text that has to be readable again, such as a password shown to the owner of the file. */
export function seal(text: string) {
  const nonce = randomBytes(NONCE_SIZE);
  const cipher = createCipheriv('aes-256-gcm', keyFor('seal'), nonce);
  const sealed = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), sealed]).toString('base64url');
}

export function unseal(sealed: string) {
  const bytes = Buffer.from(sealed, 'base64url');
  const decipher = createDecipheriv('aes-256-gcm', keyFor('seal'), bytes.subarray(0, NONCE_SIZE));
  decipher.setAuthTag(bytes.subarray(NONCE_SIZE, NONCE_SIZE + TAG_SIZE));
  return Buffer.concat([decipher.update(bytes.subarray(NONCE_SIZE + TAG_SIZE)), decipher.final()]).toString('utf8');
}

/** For tokens and keys that are only ever compared. */
export function hash(text: string) {
  return createHmac('sha256', keyFor('hash')).update(text).digest('base64url');
}

function signature(text: string) {
  return createHmac('sha256', keyFor('sign')).update(text).digest();
}

export function sameText(one: string, other: string) {
  return timingSafeEqual(Buffer.from(hash(one)), Buffer.from(hash(other)));
}

/** Makes a value that people can hold but not change. It stops working after `seconds`. */
export function sign(purpose: string, value: object, seconds: number) {
  const body = Buffer.from(JSON.stringify({ value, until: Date.now() + seconds * 1000 })).toString('base64url');
  return `${body}.${signature(`${purpose}.${body}`).toString('base64url')}`;
}

export function readSigned<Value>(purpose: string, signed: string | undefined): Value | null {
  const [body, given] = signed?.split('.') ?? [];
  if (!body || !given) return null;
  const right = signature(`${purpose}.${body}`);
  const claimed = Buffer.from(given, 'base64url');
  if (claimed.length !== right.length || !timingSafeEqual(claimed, right)) return null;
  const { value, until } = JSON.parse(Buffer.from(body, 'base64url').toString()) as { value: Value; until: number };
  return until > Date.now() ? value : null;
}
