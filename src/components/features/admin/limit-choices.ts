import { FILE_LIMITS_MB, STORAGE_LIMITS_MB } from '@/constants';

/** The value in a menu for someone without their own limit. */
export const SAME_AS_EVERYONE = 'same';

/** A limit as people read it, such as `500 MB` or `20 GB`. */
export function nameLimit(limitMb: number) {
  if (limitMb === 0) return 'No limit';
  return limitMb < 1024 ? `${limitMb} MB` : `${limitMb / 1024} GB`;
}

function toChoice(limitMb: number) {
  return { value: String(limitMb), name: nameLimit(limitMb) };
}

export const FILE_LIMIT_CHOICES = FILE_LIMITS_MB.map(toChoice);

export const STORAGE_LIMIT_CHOICES = STORAGE_LIMITS_MB.map(toChoice);

export const OWN_STORAGE_CHOICES = [{ value: SAME_AS_EVERYONE, name: 'Same as everyone' }, ...STORAGE_LIMIT_CHOICES];
