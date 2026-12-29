import { check, index, integer, pgTable, text, uuid } from 'drizzle-orm/pg-core';

import { KINDS, LIFETIMES } from '@/constants';

import { moment, oneOf } from './columns';
import { people } from './people';

/** A link where someone without an account can send what was asked for. */
export const requests = pgTable(
  'requests',
  {
    id: uuid().primaryKey().defaultRandom(),
    personId: text()
      .notNull()
      .references(() => people.id, { onDelete: 'cascade' }),
    /** The end of the link. */
    code: text().notNull().unique(),
    /** `null` is the address of the app itself. */
    domain: text(),
    name: text().notNull(),
    lifetime: text({ enum: LIFETIMES }).notNull(),
    /** When the link closes. What was sent stays. */
    endsAt: moment(),
    createdAt: moment().notNull().defaultNow()
  },
  (table) => [index().on(table.personId), check('requests_lifetime_known', oneOf(table.lifetime, LIFETIMES))]
);

/** One thing that a request asks for. */
export const wants = pgTable(
  'wants',
  {
    id: uuid().primaryKey().defaultRandom(),
    requestId: uuid()
      .notNull()
      .references(() => requests.id, { onDelete: 'cascade' }),
    place: integer().notNull(),
    name: text().notNull(),
    kind: text({ enum: KINDS }).notNull()
  },
  (table) => [index().on(table.requestId), check('wants_kind_known', oneOf(table.kind, KINDS))]
);

export type StoredRequest = typeof requests.$inferSelect;
export type StoredWant = typeof wants.$inferSelect;
