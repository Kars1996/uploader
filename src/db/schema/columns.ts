import { sql, type AnyColumn } from 'drizzle-orm';
import { timestamp } from 'drizzle-orm/pg-core';

/** A time in milliseconds, like a JavaScript date, so a date that goes out and comes back still matches. */
export function moment() {
  return timestamp({ withTimezone: true, precision: 3 });
}

/** A check that a column holds one of a fixed list. The lists come from the constants, never from a person. */
export function oneOf(column: AnyColumn, values: readonly (string | number)[]) {
  const list = values.map((value) => (typeof value === 'number' ? String(value) : `'${value}'`)).join(', ');
  return sql`${column} in (${sql.raw(list)})`;
}
