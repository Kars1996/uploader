import { eq } from 'drizzle-orm';

import { files } from '@/db/schema';
import { findLink, readState } from '@/lib/links/state';
import { notFound, Refused } from '@/lib/server/refused';
import { answerWith } from '@/lib/server/route';
import { deleteOpened } from '@/lib/storage/cleanup';
import { filePath, thumbPath } from '@/lib/storage/disk';
import { sendFile } from '@/lib/storage/send';

/** The bytes of a file, for whoever may open its link. `?thumb` gives the small picture. */
export const GET = answerWith(async (request, { code }) => {
  const file = await findLink(code!);
  const state = await readState(file);
  if (!file || state.status === 'gone') notFound();
  if (state.status !== 'open') throw new Refused('not_allowed', 'Open the link first.');

  const { id, name, type, hasThumb, openLimit } = file;
  const keepNothing = openLimit !== null;
  if (hasThumb && new URL(request.url).searchParams.has('thumb')) {
    return sendFile({ request, place: thumbPath(id), name, type: 'image/webp', keepNothing });
  }
  // With more opens, someone else may still be watching. Then the cleanup deletes it.
  const endsNow = state.file.isLast && openLimit === 1;
  const onSent = endsNow ? () => deleteOpened(eq(files.id, id)) : undefined;
  return sendFile({ request, place: filePath(id), name, type, keepNothing, onSent });
});

export const HEAD = GET;
