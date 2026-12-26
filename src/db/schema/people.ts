import { sql } from 'drizzle-orm';
import { boolean, check, index, integer, pgTable, text, uuid } from 'drizzle-orm/pg-core';

import { LINK_STYLES } from '@/constants';

import { moment, oneOf } from './columns';

/** Someone who signed in here. `id` is their id at KARS ID, the one thing about them that never changes. */
export const people = pgTable('people', {
  id: text().primaryKey(),
  name: text().notNull(),
  username: text(),
  /** Only an address that KARS ID has checked. */
  email: text(),
  picture: text(),
  /** An admin of KARS ID when they last signed in. A new role there signs them out here. */
  isAdmin: boolean().notNull().default(false),
  createdAt: moment().notNull().defaultNow()
});

/** Who may upload, besides the admins. `value` is the username or email they were invited by. */
export const uploaders = pgTable('uploaders', {
  id: uuid().primaryKey().defaultRandom(),
  value: text().notNull().unique(),
  /** Set the first time they sign in. From then on a new username or email changes nothing. */
  personId: text()
    .unique()
    .references(() => people.id, { onDelete: 'cascade' }),
  /** Their own storage limit. `null` is the one for everybody. */
  storageMb: integer(),
  createdAt: moment().notNull().defaultNow()
});

export const sessions = pgTable(
  'sessions',
  {
    tokenHash: text().primaryKey(),
    personId: text()
      .notNull()
      .references(() => people.id, { onDelete: 'cascade' }),
    /** The session at KARS ID that this one ends with. */
    karsSessionId: text(),
    createdAt: moment().notNull().defaultNow(),
    expiresAt: moment().notNull()
  },
  (table) => [index().on(table.personId), index().on(table.karsSessionId)]
);

export const settings = pgTable(
  'settings',
  {
    personId: text()
      .primaryKey()
      .references(() => people.id, { onDelete: 'cascade' }),
    removeLocation: boolean().notNull().default(true),
    copyLink: boolean().notNull().default(true),
    /** `null` is the address of the app itself. */
    domain: text(),
    linkStyle: text({ enum: LINK_STYLES }).notNull().default('short'),
    keyHash: text().notNull().unique(),
    /** The upload key, encrypted, because the settings page can show it again. */
    sealedKey: text().notNull()
  },
  (table) => [check('settings_link_style_known', oneOf(table.linkStyle, LINK_STYLES))]
);

/** The limits an admin can change. There is one row. */
export const limits = pgTable(
  'limits',
  {
    only: boolean().primaryKey().default(true),
    fileMb: integer().notNull().default(2048),
    /** For each person. 0 is no limit. */
    storageMb: integer().notNull().default(20480)
  },
  (table) => [check('limits_one_row', sql`${table.only}`)]
);

export type Person = typeof people.$inferSelect;
export type Settings = typeof settings.$inferSelect;
