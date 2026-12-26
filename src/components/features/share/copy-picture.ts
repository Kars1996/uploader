import { toast } from 'sonner';

async function toPng(address: string): Promise<Blob> {
  const picture = new Image();
  picture.src = address;
  await picture.decode();
  const canvas = document.createElement('canvas');
  canvas.width = picture.naturalWidth;
  canvas.height = picture.naturalHeight;
  canvas.getContext('2d')?.drawImage(picture, 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture is too large.'))), 'image/png')
  );
}

/** Copies the picture as PNG, the one kind every browser can put on the clipboard. */
export async function sayPictureCopied(address: string) {
  try {
    // Safari only allows this when the clipboard gets the promise during the click.
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': toPng(address) })]);
    toast('Picture copied');
  } catch {
    toast("Your browser couldn't copy it. Download it instead.");
  }
}
