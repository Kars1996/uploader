import 'server-only';

import { randomInt } from 'node:crypto';

import type { LinkStyle } from '@/constants';

// Without letters and numbers that look alike.
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
const SHORT = 6;
const LONG = 16;
const SLUG_MAX = 80;
const TRIES = 12;
const UNIQUE_VIOLATION = '23505';

const TAKEN_BY_PAGES = new Set(
  'admin api ask brand callback embeds files home kars-id login logout raw settings up icon.png apple-icon.png favicon.ico robots.txt sitemap.xml'.split(
    ' '
  )
);

function randomCode(length: number) {
  return Array.from({ length }, () => LETTERS[randomInt(LETTERS.length)]).join('');
}

function slugOf(name: string) {
  return name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/-+\./g, '.')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(-SLUG_MAX)
    .replace(/^[-.]+/, '');
}

/** Makes the end of a link. `attempt` counts from 0 and goes up when the last one was taken. */
function makeCode(style: LinkStyle, name: string, attempt: number): string {
  if (style === 'long') return randomCode(LONG);
  const slug = style === 'name' ? slugOf(name) : '';
  if (!slug) return freeOfPages(randomCode(SHORT + Math.floor(attempt / 3)));
  if (!attempt) return freeOfPages(slug);
  const dot = slug.lastIndexOf('.');
  const [start, end] = dot > 0 ? [slug.slice(0, dot), slug.slice(dot)] : [slug, ''];
  return `${start}-${randomCode(4)}${end}`;
}

function freeOfPages(code: string) {
  return TAKEN_BY_PAGES.has(code) ? `${code}-${randomCode(4)}` : code;
}

function isTaken(error: unknown) {
  const cause = error instanceof Error ? (error.cause ?? error) : null;
  return cause !== null && typeof cause === 'object' && 'code' in cause && cause.code === UNIQUE_VIOLATION;
}

/** Runs `save` until the database takes the code. `codeFor` gives another code for a name each time. */
export async function withFreeCode<Saved>(
  style: LinkStyle,
  save: (codeFor: (name: string) => string) => Promise<Saved>
) {
  for (let attempt = 0; attempt < TRIES; attempt += 1) {
    try {
      return await save((name) => makeCode(style, name, attempt));
    } catch (error) {
      if (!isTaken(error)) throw error;
    }
  }
  throw new Error('No free code was found for a link.');
}
