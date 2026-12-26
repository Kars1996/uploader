import type { FileItem } from '@/lib/contract';
import { formatDate, formatSize } from '@/lib/format';

export type EmbedFile = Pick<FileItem, 'name' | 'type' | 'size' | 'createdAt'> & {
  /** The name of its folder. */
  folder: string | null;
};

/** What someone can put in the text of an embed, with the name of each button. */
export const EMBED_BITS = [
  { bit: '{name}', name: 'File name' },
  { bit: '{size}', name: 'Size' },
  { bit: '{type}', name: 'Type' },
  { bit: '{date}', name: 'Date' },
  { bit: '{folder}', name: 'Folder' }
];

/** Such as `JPG`, from the name or else from the type the browser gave. */
function typeOf({ name, type }: EmbedFile) {
  const ending = /\.([a-z0-9]{1,8})$/i.exec(name)?.[1] ?? type.split('/')[1]?.replace(/^x-|[+;].*$/g, '');
  return !ending || ending === 'octet-stream' ? 'File' : ending.toUpperCase();
}

const FACTS: Record<string, (file: EmbedFile) => string> = {
  name: ({ name }) => name,
  size: ({ size }) => formatSize(size),
  type: typeOf,
  date: ({ createdAt }) => formatDate(createdAt),
  folder: ({ folder }) => folder ?? ''
};

/** Puts the facts of a file in place of `{name}`, `{size}` and the others. */
export function fillEmbedText(text: string, file: EmbedFile) {
  return text.replace(/\{(name|size|type|date|folder)\}/g, (_, fact: string) => FACTS[fact]!(file));
}
