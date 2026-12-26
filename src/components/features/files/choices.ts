import { OPEN_LIMITS, type Audience, type Lifetime, type OpenLimit } from '@/constants';

export const AUDIENCE_CHOICES: { value: Audience; name: string }[] = [
  { value: 'anyone', name: 'Anyone' },
  { value: 'password', name: 'Password' },
  { value: 'invited', name: 'Invited people' }
];

export const LIFETIME_CHOICES: { value: Lifetime; name: string }[] = [
  { value: 'never', name: 'Never' },
  { value: 'hour', name: 'In 1 hour' },
  { value: 'day', name: 'In 1 day' },
  { value: 'week', name: 'In 7 days' },
  { value: 'month', name: 'In 30 days' }
];

export const NEW_LIFETIME_CHOICES = LIFETIME_CHOICES.map(({ value, name }) => ({
  value,
  name: value === 'never' ? 'Never deletes' : `Deletes ${name.toLowerCase()}`
}));

function nameLimit(limit: OpenLimit) {
  if (limit === null) return 'No open limit';
  return `After ${limit} ${limit === 1 ? 'open' : 'opens'}`;
}

export const OPEN_LIMIT_CHOICES = OPEN_LIMITS.map((limit) => ({ value: String(limit), name: nameLimit(limit) }));

export function readOpenLimit(value: string): OpenLimit {
  return OPEN_LIMITS.find((limit) => String(limit) === value) ?? null;
}
