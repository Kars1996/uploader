import { LIFETIME_MS, type Lifetime } from '@/constants';

/** When something that starts now is over, or `null` for never. */
export function endOf(lifetime: Lifetime) {
  const lasts = LIFETIME_MS[lifetime];
  return lasts === null ? null : new Date(Date.now() + lasts);
}
