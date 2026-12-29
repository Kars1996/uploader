import { notFound } from './refused';

export function isId(text: string) {
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(text);
}

/** The database fails on an id that is not a UUID, so it counts as unknown first. */
export function readId(text: string) {
  return isId(text) ? text : notFound();
}

export function readPartNumber(text: string) {
  return /^\d{1,7}$/.test(text) ? Number(text) : notFound();
}
