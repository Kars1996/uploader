import { crc32 } from './crc32';

// Cameras write the place in the Exif data, and some apps write it again as XMP text. Both are blanked in place, so
// the picture keeps its size, its turn and its quality. The same code runs in the browser and on the server.

const GPS_POINTER = 0x8825;
const TYPE_SIZES = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
const LOCATION_TEXT = /[\w-]+:GPS\w+\s*=\s*(?:"[^"]*"|'[^']*')|<([\w-]+:GPS\w+)(?:\s[^>]*)?>[^]*?<\/\1>/g;

// oxlint-disable-next-line no-control-regex
const PACKED_TEXT = /^(zTXtXML:com\.adobe\.xmp|iTXtXML:com\.adobe\.xmp\0\x01|[izt][TE]XtRaw profile type )/;

function find(bytes: Uint8Array, text: string, from: number) {
  const wanted = Uint8Array.from(text, (letter) => letter.charCodeAt(0));
  for (let at = bytes.indexOf(wanted[0]!, from); at !== -1; at = bytes.indexOf(wanted[0]!, at + 1)) {
    if (wanted.every((byte, index) => bytes[at + index] === byte)) return at;
  }
  return -1;
}

/** Blanks the GPS part of the Exif block that starts at `start`. */
function blankGps(bytes: Uint8Array, start: number) {
  const view = new DataView(bytes.buffer, bytes.byteOffset + start, bytes.byteLength - start);
  const little = view.byteLength >= 8 && view.getUint32(0) === 0x49492a00;
  if (!little && !(view.byteLength >= 8 && view.getUint32(0) === 0x4d4d002a)) return;

  function entries(at: number) {
    if (at + 2 > view.byteLength) return [];
    const count = Math.min(view.getUint16(at, little), Math.floor((view.byteLength - at - 2) / 12));
    return Array.from({ length: count }, (_, index) => at + 2 + index * 12);
  }

  for (const entry of entries(view.getUint32(4, little))) {
    if (view.getUint16(entry, little) !== GPS_POINTER) continue;
    const place = view.getUint32(entry + 8, little);
    for (const item of entries(place)) {
      const size = (TYPE_SIZES[view.getUint16(item + 2, little)] ?? 0) * view.getUint32(item + 4, little);
      const value = view.getUint32(item + 8, little);
      if (size > 4 && value + size <= view.byteLength) bytes.fill(0, start + value, start + value + size);
      bytes.fill(0, start + item, start + item + 12);
    }
    if (place + 2 <= view.byteLength) view.setUint16(place, 0);
    bytes.fill(0, start + entry + 2, start + entry + 12);
    // An unused tag that readers skip. Zero could be read as another tag.
    view.setUint16(entry, 0xea1c, little);
  }
}

function blankText(bytes: Uint8Array) {
  for (let at = find(bytes, '<x:xmpmeta', 0); at !== -1; at = find(bytes, '<x:xmpmeta', at + 1)) {
    const end = find(bytes, '</x:xmpmeta>', at);
    if (end === -1) break;
    // One letter for each byte keeps every position the same.
    const text = new TextDecoder('latin1').decode(bytes.subarray(at, end));
    for (const match of text.matchAll(LOCATION_TEXT)) {
      bytes.fill(0x20, at + match.index, at + match.index + match[0].length);
    }
  }
}

/** Blanks compressed text that can hold the place, and repairs the checksum of every block. */
function cleanPng(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let at = 8; at + 12 <= bytes.length;) {
    const end = at + 8 + view.getUint32(at);
    if (end + 4 > bytes.length) return;
    const start = new TextDecoder('latin1').decode(bytes.subarray(at + 4, Math.min(end, at + 40)));
    if (PACKED_TEXT.test(start)) {
      bytes.fill(0, at + 8, end);
      // A private name that every reader skips.
      bytes.set([0x62, 0x6c, 0x4e, 0x6b], at + 4);
    }
    view.setUint32(end, crc32(bytes.subarray(at + 4, end)));
    at = end + 4;
  }
}

/** Blanks the place a photo was taken, in the bytes themselves. Other files stay as they are. */
export function removeLocation(bytes: Uint8Array, type: string) {
  if (!type.startsWith('image/') || type === 'image/svg+xml') return;
  const isPng = type === 'image/png';
  const starts = isPng ? ['eXIf'] : ['Exif\0\0', 'EXIF'];
  blankText(bytes);
  for (const start of starts) {
    for (let at = find(bytes, start, 0); at !== -1; at = find(bytes, start, at + 1)) {
      // WebP has the length of the block between its name and the data. Some writers repeat the JPEG name there.
      const offsets = start === 'EXIF' ? [8, 14] : [start.length];
      for (const offset of offsets) blankGps(bytes, at + offset);
    }
  }
  if (isPng) cleanPng(bytes);
}
