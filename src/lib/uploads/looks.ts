const PATIENCE_MS = 5000;
const THUMB_WIDTH = 880;

type Looks = { width: number | null; height: number | null; thumb: Blob | null };

const UNKNOWN: Looks = { width: null, height: null, thumb: null };

async function readPicture(blob: Blob): Promise<Looks> {
  const picture = await createImageBitmap(blob);
  const { width, height } = picture;
  const scale = Math.min(1, THUMB_WIDTH / width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const thumb = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.8));
  return { width, height, thumb };
}

function readVideo(blob: Blob): Promise<Looks> {
  const video = document.createElement('video');
  const address = URL.createObjectURL(blob);
  return new Promise<Looks>((resolve, reject) => {
    video.muted = true;
    video.preload = 'metadata';
    video.onloadedmetadata = () =>
      resolve({ width: video.videoWidth || null, height: video.videoHeight || null, thumb: null });
    video.onerror = reject;
    video.src = address;
  }).finally(() => URL.revokeObjectURL(address));
}

/** Reads the size of a picture or video, and makes a small picture. An upload never waits long or fails for it. */
export async function readLooks(blob: Blob): Promise<Looks> {
  const read = blob.type.startsWith('image/') ? readPicture : blob.type.startsWith('video/') ? readVideo : null;
  if (!read) return UNKNOWN;
  const tooLate = new Promise<Looks>((resolve) => setTimeout(resolve, PATIENCE_MS, UNKNOWN));
  return Promise.race([read(blob).catch(() => UNKNOWN), tooLate]);
}
