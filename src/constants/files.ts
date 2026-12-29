export const AUDIENCES = ['anyone', 'password', 'invited'] as const;
export type Audience = (typeof AUDIENCES)[number];

export const LIFETIMES = ['never', 'hour', 'day', 'week', 'month'] as const;
export type Lifetime = (typeof LIFETIMES)[number];

const HOUR_MS = 3_600_000;

export const LIFETIME_MS: Record<Lifetime, number | null> = {
  never: null,
  hour: HOUR_MS,
  day: 24 * HOUR_MS,
  week: 7 * 24 * HOUR_MS,
  month: 30 * 24 * HOUR_MS
};

/** `null` means people can open it as often as they like. */
export const OPEN_LIMITS = [null, 1, 5, 25] as const;
export type OpenLimit = (typeof OPEN_LIMITS)[number];

/** A secret is text, such as a password. It is always encrypted. */
export const KINDS = ['file', 'secret'] as const;
export type Kind = (typeof KINDS)[number];

export const LINK_STYLES = ['short', 'name', 'long'] as const;
export type LinkStyle = (typeof LINK_STYLES)[number];

export const EMBED_STYLES = ['card', 'file'] as const;

export const PICTURE_SIZES = ['large', 'small', 'none'] as const;

export const NAME_MAX = 200;
export const FOLDER_NAME_MAX = 40;
export const PASSWORD_MAX = 100;
export const GUESTS_MAX = 50;
/** Letters in a secret. */
export const SECRET_MAX = 20_000;
/** Things someone can ask for with one link. */
export const WANTS_MAX = 20;

/** Bytes of the file in one request. Cloudflare refuses a request over 100 MB. */
export const PART_SIZE = 8 * 1024 * 1024;

/** What AES-GCM adds to each encrypted part. */
export const TAG_SIZE = 16;

/** Files in one page of the list. */
export const PAGE_SIZE = 60;

/** For the biggest file, in MB. */
export const FILE_LIMITS_MB = [100, 500, 1024, 2048, 5120, 10240] as const;

/** For everything one person keeps here, in MB. 0 is no limit. */
export const STORAGE_LIMITS_MB = [1024, 5120, 20480, 51200, 102400, 0] as const;
