import type { Audience, Kind, Lifetime, LinkStyle, OpenLimit } from '@/constants';

import type { Embed } from './inputs';

/** What every refused request answers with. */
export type Refusal = {
  error: ErrorCode;
  /** Plain words for the person, ready to show. */
  message: string;
  /** For `wrong_password`. */
  triesLeft?: number;
};

export type ErrorCode =
  | 'bad_request'
  | 'signed_out'
  | 'not_allowed'
  | 'not_found'
  | 'taken'
  | 'too_big'
  | 'full'
  | 'wrong_password'
  | 'too_many_tries'
  | 'server_error';

export type FileItem = {
  id: string;
  kind: Kind;
  name: string;
  type: string;
  size: number;
  /** The link without `https://`, and without the key of an encrypted file. */
  link: string;
  folderId: string | null;
  audience: Audience;
  password: string | null;
  guests: Guest[];
  lifetime: Lifetime;
  /** An ISO date. */
  endsAt: string | null;
  openLimit: OpenLimit;
  opens: number;
  /** When a secret had its last open. Only its name is left then. */
  closedAt: string | null;
  encrypted: boolean;
  embed: boolean;
  width: number | null;
  height: number | null;
  /** The address of a small picture, for the owner only. */
  thumb: string | null;
  createdAt: string;
};

export type Guest = { value: string; name: string | null; picture: string | null };

export type FilePage = { files: FileItem[]; next: string | null };

export type Folder = { id: string; name: string };

export type RequestItem = {
  id: string;
  name: string;
  /** The link without `https://` and without the key. */
  link: string;
  /** Always, so the parts that show a file's link and lock take a request too. */
  encrypted: true;
  lifetime: Lifetime;
  /** An ISO date. */
  endsAt: string | null;
  wants: Want[];
  createdAt: string;
};

export type Want = {
  id: string;
  name: string;
  kind: Kind;
  /** `null` until it was sent. */
  file: SentFile | null;
};

export type SentFile = {
  name: string;
  type: string;
  size: number;
  /** Makes the key of this file from the key of the request. */
  salt: string;
};

/** What someone sees at the link of a request. */
export type AskState = {
  /** The name of whoever asks. */
  from: string;
  wants: (Pick<Want, 'id' | 'name' | 'kind'> & { isSent: boolean })[];
};

export type StartedUpload = { id: string; partSize: number };

export type SettingsAnswer = {
  removeLocation: boolean;
  copyLink: boolean;
  domain: string | null;
  linkStyle: LinkStyle;
  key: string;
  /** The app's own host first, then the others that point here. */
  domains: string[];
};

export type Uploader = {
  id: string;
  value: string;
  /** `null` until their first sign-in. */
  name: string | null;
  picture: string | null;
  /** Bytes of all their files. */
  used: number;
  /** Their own limit. `null` is the one for everybody, and 0 is no limit. */
  storageMb: number | null;
};

export type Limits = {
  fileMb: number;
  /** For each person. 0 is no limit. */
  storageMb: number;
};

export type Embeds = {
  all: Embed;
  folders: { folderId: string; embed: Embed }[];
};

export type Viewer = {
  id: string;
  name: string;
  username: string | null;
  picture: string | null;
  isAdmin: boolean;
};

/** What someone sees at a link. */
export type LinkState =
  /** `openedAt` is when a secret had its last open. */
  | { status: 'gone'; openedAt: string | null }
  | { status: 'password' }
  /** Nobody is signed in. `signIn` is where to go. */
  | { status: 'signed_out'; signIn: string }
  /** Someone is signed in and is not on the list. `signIn` lets them pick another account. */
  | { status: 'not_invited'; signIn: string }
  /** Opening counts, so it waits for `POST /api/open/[code]`. With one left, ask first. */
  | { status: 'limited'; opensLeft: number }
  | { status: 'open'; file: OpenFile };

export type OpenFile = {
  kind: Kind;
  name: string;
  type: string;
  size: number;
  encrypted: boolean;
  width: number | null;
  height: number | null;
  /** Answers range requests. Add `?download` to save it. */
  raw: string;
  /** This was the last open: the server deletes the file once `raw` was sent in full. Fetch it one time and keep it. */
  isLast: boolean;
};

export type StaffPerson = { id: string; name: string; username: string | null; picture: string | null };

/** A file of anyone, as an admin sees it. It never has the password or the invited people. */
export type StaffFile = {
  id: string;
  kind: Kind;
  name: string;
  type: string;
  size: number;
  link: string;
  audience: Audience;
  endsAt: string | null;
  openLimit: OpenLimit;
  opens: number;
  /** Nobody but the people with the full link can open these. */
  encrypted: boolean;
  width: number | null;
  height: number | null;
  thumb: string | null;
  createdAt: string;
  person: StaffPerson;
};

export type StaffFilePage = { files: StaffFile[]; next: string | null };
