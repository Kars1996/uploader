import type { FileItem, Folder } from '@/lib/contract';
import type { EmbedFile } from '@/lib/embeds/fill';

export type PreviewKind = 'picture' | 'video' | 'file';

export type PreviewFile = EmbedFile & {
  link: string;
  picture: string | null;
};

const EXAMPLES: Record<PreviewKind, Omit<PreviewFile, 'createdAt' | 'folder'>> = {
  picture: {
    name: 'revuelto.jpg',
    type: 'image/jpeg',
    size: 4_100_000,
    link: 'r2mn8c',
    picture: '/home/revuelto.jpg'
  },
  video: {
    name: 'whispering-gallery.mp4',
    type: 'video/mp4',
    size: 18_000_000,
    link: 't3cy6h',
    picture: '/home/whispering-gallery.jpg'
  },
  file: { name: 'brand-fonts.zip', type: 'application/zip', size: 22_000_000, link: '9xac4p', picture: null }
};

function previewKindOf({ type }: FileItem): PreviewKind {
  if (type.startsWith('image/')) return 'picture';
  return type.startsWith('video/') ? 'video' : 'file';
}

type Finding = {
  kind: PreviewKind;
  /** Newest first. */
  files: FileItem[];
  folders: Folder[];
  /** The folder whose embed is on the screen. */
  folder: Folder | null;
  host: string;
};

/** The newest file of a kind that Discord can show, or an example until there is one. */
export function findPreviewFile({ kind, files, folders, folder, host }: Finding): PreviewFile {
  const file = files.find((one) => !one.encrypted && previewKindOf(one) === kind && (kind !== 'picture' || one.thumb));
  if (!file) {
    const example = EXAMPLES[kind];
    const createdAt = new Date().toISOString();
    return { ...example, link: `${host}/${example.link}`, createdAt, folder: folder?.name ?? null };
  }
  return {
    ...file,
    picture: file.thumb,
    folder: folders.find(({ id }) => id === file.folderId)?.name ?? null
  };
}
