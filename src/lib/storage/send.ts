import 'server-only';

import { stat } from 'node:fs/promises';

import { notFound } from '@/lib/server/refused';

import { readRange } from './disk';
import { servedAs } from './types';

type Sending = {
  request: Request;
  place: string;
  name: string;
  type: string;
  /** For a file that can only be opened a few times, so no copy stays behind. */
  keepNothing?: boolean;
  /** Runs once every byte went out in one answer. */
  onSent?: () => Promise<unknown>;
};

/** Reads `bytes=0-99`, `bytes=100-` and `bytes=-50`. Gives `null` for a range that can't be served. */
function readRangeHeader(header: string, size: number) {
  const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(header) ?? [];
  if (!from && !to) return null;
  const start = from ? Number(from) : Math.max(0, size - Number(to));
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1;
  return start <= end && start < size ? { start, end } : null;
}

function afterwards(body: ReadableStream<Uint8Array>, work: () => Promise<unknown>) {
  return body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      async flush() {
        await work();
      }
    })
  );
}

export async function sendFile({ request, place, name, type, keepNothing, onSent }: Sending) {
  const found = await stat(place).catch(() => null);
  if (!found) notFound();
  const { size, mtimeMs } = found;
  const served = servedAs(type);
  const isDownload = !served.canShow || new URL(request.url).searchParams.has('download');
  const tag = `"${size.toString(36)}-${Math.round(mtimeMs).toString(36)}"`;
  const headers = new Headers({
    'accept-ranges': 'bytes',
    'cache-control': keepNothing ? 'private, no-store' : 'private, no-cache',
    'content-disposition': `${isDownload ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (letter) => `%${letter.charCodeAt(0).toString(16)}`)}`,
    'content-security-policy':
      "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:; media-src 'self'",
    'content-type': served.type,
    'x-content-type-options': 'nosniff',
    'x-robots-tag': 'noindex',
    etag: tag
  });

  if (!keepNothing && request.headers.get('if-none-match') === tag) return new Response(null, { status: 304, headers });

  const rangeHeader = request.headers.get('range');
  const sameFile = [null, tag].includes(request.headers.get('if-range'));
  if (rangeHeader?.startsWith('bytes=') && !rangeHeader.includes(',') && sameFile && size) {
    const range = readRangeHeader(rangeHeader, size);
    if (!range) {
      headers.set('content-range', `bytes */${size}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set('content-range', `bytes ${range.start}-${range.end}/${size}`);
    headers.set('content-length', String(range.end - range.start + 1));
    const body = request.method === 'HEAD' ? null : readRange(place, range.start, range.end);
    return new Response(body, { status: 206, headers });
  }

  headers.set('content-length', String(size));
  if (request.method === 'HEAD') return new Response(null, { headers });
  if (!size) {
    await onSent?.();
    return new Response('', { headers });
  }
  const body = readRange(place, 0, size - 1);
  return new Response(onSent ? afterwards(body, onSent) : body, { headers });
}
