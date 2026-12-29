import type { OpenFile } from '@/lib/contract';

const TEXT_MAX = 1_000_000;
const TEXT_TYPE =
  /^(text\/.+|application\/(json|xml|javascript|typescript|x-(yaml|sh|toml|httpd-php|python)|sql|toml|yaml))$/;
// Browsers don't know the type of most code, and take TypeScript for a video.
const TEXT_ENDING =
  /\.(txt|md|mdx|csv|tsv|log|json|jsonc|ya?ml|toml|ini|env|conf|xml|html?|css|scss|m?[jt]sx?|cjs|vue|svelte|astro|py|rb|php|go|rs|java|kt|swift|cs?|cc|cpp|h|hpp|lua|sql|sh|bat|ps1|diff|patch|srt|vtt)$/i;

export type FileKind = 'picture' | 'video' | 'audio' | 'text' | 'other';

export function kindOf({ name, type, size }: Pick<OpenFile, 'name' | 'type' | 'size'>): FileKind {
  if (TEXT_TYPE.test(type) || TEXT_ENDING.test(name)) return size < TEXT_MAX ? 'text' : 'other';
  if (type.startsWith('image/')) return 'picture';
  if (type.startsWith('video/')) return 'video';
  if (type.startsWith('audio/')) return 'audio';
  return 'other';
}

/** What stands on the tile of a file or a secret. */
export function tileOf({ kind, name }: Pick<OpenFile, 'kind' | 'name'>) {
  return kind === 'secret' ? '•••' : endingOf(name);
}

/** The end of a file's name, such as `zip`, short enough for a tile. */
export function endingOf(name: string) {
  return /\.([^.\s]{1,5})$/.exec(name)?.[1]?.toLowerCase() ?? 'file';
}
