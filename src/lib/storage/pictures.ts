import 'server-only';

import { readFile, writeFile } from 'node:fs/promises';

import sharp from 'sharp';

import { removeLocation } from '@/lib/photos/remove-location';

import { filePath, sizeOnDisk, thumbPath } from './disk';

const THUMB_WIDTH = 720;
const MOST_BYTES = 100 * 1024 * 1024;
const MOST_PIXELS = 100_000_000;
const DRAWN_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif']);

// The files don't stay open in a cache, and each picture is only read once.
sharp.cache(false);

export async function cleanPicture(id: string, type: string) {
  if (!type.startsWith('image/') || (await sizeOnDisk(id)) > MOST_BYTES) return;
  const bytes = await readFile(filePath(id));
  const before = Buffer.from(bytes);
  removeLocation(bytes, type);
  if (!bytes.equals(before)) await writeFile(filePath(id), bytes);
}

/** Makes the small picture and reads the size. Gives `null` when the file is not a picture that can be read. */
export async function readPicture(id: string, type: string) {
  if (!DRAWN_TYPES.has(type) || (await sizeOnDisk(id)) > MOST_BYTES) return null;
  try {
    const picture = sharp(filePath(id), { limitInputPixels: MOST_PIXELS });
    const { autoOrient } = await picture.metadata();
    await picture
      .autoOrient()
      .resize({ width: THUMB_WIDTH, height: THUMB_WIDTH, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 78 })
      .toFile(thumbPath(id));
    return autoOrient;
  } catch {
    return null;
  }
}
