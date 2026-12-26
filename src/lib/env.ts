import 'server-only';

import path from 'node:path';

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name}. See .env.example.`);
  return value;
}

function list(name: string) {
  return (process.env[name] ?? '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

// Read when first used, so a build needs none of them.
export const env = {
  get url() {
    return new URL(process.env.UPLOADER_URL ?? 'https://uploader.kars.bio').origin;
  },
  get databaseUrl() {
    return required('DATABASE_URL');
  },
  /** The email of the KARS ID that is always an admin. */
  get owner() {
    return required('UPLOADER_OWNER').toLowerCase();
  },
  /** Other hosts that point here, for links. */
  get domains() {
    return list('UPLOADER_DOMAINS');
  },
  get dataDir() {
    return path.resolve(process.env.UPLOADER_DATA ?? '.data');
  },
  get secret() {
    return process.env.UPLOADER_SECRET;
  },
  /** The header a proxy sets to the visitor's address, such as `cf-connecting-ip`. */
  get ipHeader() {
    return process.env.UPLOADER_IP_HEADER?.toLowerCase();
  },
  get karsId() {
    return {
      clientId: required('KARS_ID_CLIENT_ID'),
      clientSecret: required('KARS_ID_CLIENT_SECRET'),
      issuer: process.env.KARS_ID_ISSUER || undefined
    };
  },
  /** Reports go out through Fumi. Without both, the Report button is hidden. */
  get mail() {
    const { KARS_MAIL_URL: url, KARS_MAIL_KEY: key } = process.env;
    return url && key ? { url, key } : null;
  }
};
