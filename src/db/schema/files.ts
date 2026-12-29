import { isNotNull, sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  unique,
  uuid,
  type AnyPgColumn
} from 'drizzle-orm/pg-core';

import { AUDIENCES, EMBED_STYLES, KINDS, LIFETIMES, OPEN_LIMITS, PICTURE_SIZES } from '@/constants';

import { moment, oneOf } from './columns';
import { people } from './people';
import { wants } from './requests';

export const folders = pgTable(
  'folders',
  {
    id: uuid().primaryKey().defaultRandom(),
    personId: text()
      .notNull()
      .references(() => people.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    createdAt: moment().notNull().defaultNow()
  },
  (table) => [unique().on(table.personId, table.name)]
);

export const files = pgTable(
  'files',
  {
    id: uuid().primaryKey().defaultRandom(),
    personId: text()
      .notNull()
      .references(() => people.id, { onDelete: 'cascade' }),
    folderId: uuid().references(() => folders.id, { onDelete: 'set null' }),
    kind: text({ enum: KINDS }).notNull().default('file'),
    /** The end of the link. `null` until the upload is finished, and always for a file that was sent to a request. */
    code: text().unique(),
    /** `null` is the address of the app itself. */
    domain: text(),
    name: text().notNull(),
    type: text().notNull(),
    /** Bytes on disk, so an encrypted file counts its tags too. */
    size: bigint({ mode: 'number' }).notNull(),
    width: integer(),
    height: integer(),
    hasThumb: boolean().notNull().default(false),
    audience: text({ enum: AUDIENCES }).notNull().default('anyone'),
    /** Encrypted, because the owner can read it again. */
    sealedPassword: text(),
    lifetime: text({ enum: LIFETIMES }).notNull().default('never'),
    endsAt: moment(),
    openLimit: integer().$type<Exclude<(typeof OPEN_LIMITS)[number], null>>(),
    opens: integer().notNull().default(0),
    /** When the last allowed open was used. That person still gets the bytes for a short while. */
    closedAt: moment(),
    encrypted: boolean().notNull().default(false),
    embed: boolean().notNull().default(true),
    /** For an upload that takes the place of another file. */
    replacesId: uuid().references((): AnyPgColumn => files.id, { onDelete: 'set null' }),
    /** What this file answers, when it was sent to a request. `personId` is then whoever asked. */
    wantId: uuid().references(() => wants.id, { onDelete: 'cascade' }),
    /** When all of it was sent to the request. */
    sentAt: moment(),
    /** Makes the key of a sent file from the key of the request. */
    salt: text(),
    createdAt: moment().notNull().defaultNow()
  },
  (table) => [
    index().on(table.personId, table.createdAt, table.id),
    index().on(table.folderId),
    index().on(table.endsAt).where(isNotNull(table.endsAt)),
    index().on(table.wantId),
    check('files_kind_known', oneOf(table.kind, KINDS)),
    check('files_secret_encrypted', sql`${table.kind} <> 'secret' or ${table.encrypted}`),
    check('files_audience_known', oneOf(table.audience, AUDIENCES)),
    check('files_lifetime_known', oneOf(table.lifetime, LIFETIMES)),
    check(
      'files_open_limit_known',
      oneOf(
        table.openLimit,
        OPEN_LIMITS.filter((limit) => limit !== null)
      )
    ),
    check('files_password_set', sql`${table.audience} <> 'password' or ${table.sealedPassword} is not null`)
  ]
);

/** Who can open a file for invited people. `value` is the username or email they were invited by. */
export const guests = pgTable(
  'guests',
  {
    fileId: uuid()
      .notNull()
      .references(() => files.id, { onDelete: 'cascade' }),
    value: text().notNull(),
    /** Set the first time they open it. From then on a new username or email changes nothing. */
    personId: text().references(() => people.id, { onDelete: 'cascade' }),
    createdAt: moment().notNull().defaultNow()
  },
  (table) => [primaryKey({ columns: [table.fileId, table.value] }), index().on(table.personId)]
);

/** How Discord shows links. The row without a folder is for all files, and a folder can have its own. */
export const embeds = pgTable(
  'embeds',
  {
    id: uuid().primaryKey().defaultRandom(),
    personId: text()
      .notNull()
      .references(() => people.id, { onDelete: 'cascade' }),
    folderId: uuid().references(() => folders.id, { onDelete: 'cascade' }),
    style: text({ enum: EMBED_STYLES }).notNull(),
    site: text().notNull(),
    author: text().notNull(),
    title: text().notNull(),
    text: text().notNull(),
    picture: text({ enum: PICTURE_SIZES }).notNull(),
    colour: text().notNull()
  },
  (table) => [
    unique().on(table.personId, table.folderId).nullsNotDistinct(),
    check('embeds_style_known', oneOf(table.style, EMBED_STYLES)),
    check('embeds_picture_known', oneOf(table.picture, PICTURE_SIZES)),
    check('embeds_colour_is_hex', sql`${table.colour} ~ '^#[0-9a-f]{6}$'`)
  ]
);

export type StoredFile = typeof files.$inferSelect;
export type StoredEmbed = typeof embeds.$inferSelect;
