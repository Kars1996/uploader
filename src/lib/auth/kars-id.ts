import 'server-only';

import { createKarsId, type KarsId } from '@kars/id';

import { env } from '@/lib/env';

let karsId: KarsId | undefined;

export function getKarsId() {
  return (karsId ??= createKarsId({ ...env.karsId, redirectUri: `${env.url}/callback`, scopes: ['role'] }));
}
