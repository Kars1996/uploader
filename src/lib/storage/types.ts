const SAFE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/avif',
  'image/bmp',
  'image/svg+xml',
  'video/mp4',
  'video/webm',
  'video/ogg',
  'video/quicktime',
  'audio/mpeg',
  'audio/mp4',
  'audio/aac',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/webm',
  'audio/flac',
  'audio/x-m4a'
]);

const TEXT_TYPES = new Set(['application/json', 'application/xml', 'application/javascript', 'application/x-yaml']);

const UNKNOWN_TYPE = 'application/octet-stream';

/** Browsers send the type of a file as text, and anyone can send anything. */
export function cleanType(type: string) {
  const plain = type.split(';')[0]!.trim().toLowerCase();
  return /^[a-z0-9.+-]{1,60}\/[a-z0-9.+-]{1,120}$/.test(plain) ? plain : UNKNOWN_TYPE;
}

/** How a browser may open the file. Everything else is only saved, so no page can run on this address. */
export function servedAs(type: string) {
  if (SAFE_TYPES.has(type)) return { type, canShow: true };
  if (type.startsWith('text/') || TEXT_TYPES.has(type)) return { type: 'text/plain; charset=utf-8', canShow: true };
  return { type: UNKNOWN_TYPE, canShow: false };
}
