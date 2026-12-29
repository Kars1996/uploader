import { z } from 'zod';

import {
  AUDIENCES,
  EMBED_STYLES,
  FILE_LIMITS_MB,
  FOLDER_NAME_MAX,
  KINDS,
  LIFETIMES,
  LINK_STYLES,
  NAME_MAX,
  OPEN_LIMITS,
  PASSWORD_MAX,
  PICTURE_SIZES,
  STORAGE_LIMITS_MB,
  WANTS_MAX
} from '@/constants';

/** Takes out letters that break a file name, and hidden ones that turn text around to fake an extension. */
export function cleanName(name: string) {
  return name
    .replace(/[\u202a-\u202e\u2066-\u2069\u200e\u200f]/g, '')
    .replace(/[\p{Cc}\\/]/gu, '_')
    .trim();
}

const audience = z.enum(AUDIENCES);
const kind = z.enum(KINDS);
const lifetime = z.enum(LIFETIMES);
const openLimit = z.union(OPEN_LIMITS.map((limit) => z.literal(limit)));
const title = z.string().trim().min(1, 'Give it a name.').max(NAME_MAX, 'That name is too long.');
const fileName = z
  .string()
  .transform(cleanName)
  .pipe(z.string().min(1, 'Give it a name.').max(NAME_MAX, 'That name is too long.'));
const password = z.string().trim().min(1, 'Type a password.').max(PASSWORD_MAX, 'That password is too long.');

export const listFilesInput = z.object({
  /** A folder's id. Without it, every file. */
  folder: z.uuid().optional(),
  word: z.string().max(NAME_MAX).optional(),
  /** `next` from the page before. */
  after: z.string().max(100).optional()
});

export const listStaffFilesInput = listFilesInput.omit({ folder: true }).extend({
  /** Someone's id at KARS ID. Without it, everyone. */
  person: z.string().max(100).optional()
});

export const startUploadInput = z.object({
  kind,
  name: fileName,
  type: z.string().max(200),
  /** Bytes that will be sent. For an encrypted file, that includes the tags. */
  size: z.int().min(0),
  folderId: z.uuid().nullable(),
  audience,
  lifetime,
  openLimit,
  encrypted: z.boolean(),
  /** The size of a picture or video in pixels, when the browser knows it. */
  width: z.int().positive().max(100_000).nullable(),
  height: z.int().positive().max(100_000).nullable(),
  /** A file this one takes the place of. It keeps the settings, and the link changes. */
  replaces: z.uuid().optional()
});
export type StartUploadInput = z.infer<typeof startUploadInput>;

export const changeFileInput = z
  .object({
    name: fileName,
    folderId: z.uuid().nullable(),
    audience,
    password,
    lifetime,
    openLimit,
    embed: z.boolean()
  })
  .partial();
export type ChangeFileInput = z.infer<typeof changeFileInput>;

export const addRequestInput = z.object({
  name: title,
  lifetime,
  wants: z
    .array(z.object({ name: title, kind }))
    .min(1)
    .max(WANTS_MAX)
});
export type AddRequestInput = z.infer<typeof addRequestInput>;

export const changeRequestInput = addRequestInput.omit({ wants: true }).partial();
export type ChangeRequestInput = z.infer<typeof changeRequestInput>;

/** What someone without an account sends to a request. It is always encrypted. */
export const sendInput = startUploadInput.pick({ name: true, type: true, size: true }).extend({
  wantId: z.uuid(),
  salt: z.string().regex(/^[\w-]{22}$/)
});
export type SendInput = z.infer<typeof sendInput>;

/** A KARS ID username or an email, for a guest or someone who may upload. */
export const personInput = z.object({
  value: z
    .string()
    .trim()
    .toLowerCase()
    .transform((value) => value.replace(/^@/, ''))
    .refine((value) => /^([a-z0-9._-]{1,64}|[^\s@]+@[^\s@]+\.[^\s@]+)$/.test(value) && value.length <= 254, {
      message: 'Type a KARS ID or an email.'
    })
});

/** What KARS ID sends when one of its admins changes who may upload. */
export const karsUploaderInput = z.object({
  canUpload: z.boolean(),
  name: z.string().trim().min(1).max(200),
  username: z.string().toLowerCase().max(64).nullable(),
  email: z.email().toLowerCase().max(254)
});
export type KarsUploaderInput = z.infer<typeof karsUploaderInput>;

const storageMb = z.union(STORAGE_LIMITS_MB.map((limit) => z.literal(limit)));

export const changeUploaderInput = z.object({ storageMb: storageMb.nullable() });

export const changeLimitsInput = z
  .object({ fileMb: z.union(FILE_LIMITS_MB.map((limit) => z.literal(limit))), storageMb })
  .partial();
export type ChangeLimitsInput = z.infer<typeof changeLimitsInput>;

export const folderInput = z.object({
  name: z.string().trim().min(1, 'Give it a name.').max(FOLDER_NAME_MAX, 'That name is too long.')
});

export const changeSettingsInput = z
  .object({
    removeLocation: z.boolean(),
    copyLink: z.boolean(),
    /** `null` is the address of the app itself. */
    domain: z.string().max(253).nullable(),
    linkStyle: z.enum(LINK_STYLES)
  })
  .partial();
export type ChangeSettingsInput = z.infer<typeof changeSettingsInput>;

export const embedInput = z.object({
  style: z.enum(EMBED_STYLES),
  site: z.string().max(80),
  author: z.string().max(80),
  title: z.string().max(200),
  text: z.string().max(600),
  picture: z.enum(PICTURE_SIZES),
  colour: z
    .string()
    .toLowerCase()
    .regex(/^#[0-9a-f]{6}$/, 'Use a code like #3f7bff.')
});
export type Embed = z.infer<typeof embedInput>;

export const saveEmbedInput = z.object({ folderId: z.uuid().nullable(), embed: embedInput });

export const openInput = z.object({ password: z.string().max(PASSWORD_MAX).optional() });
