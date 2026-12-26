import assert from 'node:assert/strict';
import { test } from 'node:test';

import sharp from 'sharp';

import { removeLocation } from '@/lib/photos/remove-location';

const XMP = `<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:exif="http://ns.adobe.com/exif/1.0/" xmlns:dc="http://purl.org/dc/elements/1.1/" exif:GPSLatitude="51,30.123N" dc:format="image/jpeg"><exif:GPSLongitude>0,7.5W</exif:GPSLongitude></rdf:Description></rdf:RDF></x:xmpmeta>`;

async function photo(format: 'jpeg' | 'png' | 'webp') {
  const buffer = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#336699' } })
    .withExif({
      IFD0: { Make: 'Camera', Orientation: '6' },
      IFD3: {
        GPSLatitudeRef: 'N',
        GPSLatitude: '51/1 30/1 3230/100',
        GPSLongitudeRef: 'W',
        GPSLongitude: '0/1 7/1 0/1'
      }
    })
    .withXmp(XMP)
    .toFormat(format)
    .toBuffer();
  return new Uint8Array(buffer);
}

for (const format of ['jpeg', 'png', 'webp'] as const) {
  test(`a ${format} loses the place and nothing else`, async () => {
    const bytes = await photo(format);
    const before = await sharp(bytes).metadata();
    assert.ok(before.exif!.includes('Camera'));
    assert.ok(before.xmp!.includes('GPSLatitude'));
    const size = bytes.length;
    const pixels = await sharp(bytes).raw().toBuffer();

    removeLocation(bytes, `image/${format}`);

    const after = await sharp(bytes).metadata();
    assert.equal(bytes.length, size);
    assert.deepEqual(await sharp(bytes).raw().toBuffer(), pixels);
    assert.ok(after.exif!.includes('Camera'));
    assert.equal(after.orientation, before.orientation);
    assert.ok(!after.xmp?.includes('GPS'));
    // sharp packs this text in a PNG, and the whole block goes.
    assert.equal(after.xmp?.includes('dc:format'), format === 'png' ? undefined : true);
    // 3230/100, the seconds of the latitude, in both byte orders.
    assert.ok(!after.exif!.includes(Buffer.from([0x9e, 0x0c, 0, 0, 0x64, 0, 0, 0])));
    assert.ok(!after.exif!.includes(Buffer.from([0, 0, 0x0c, 0x9e, 0, 0, 0, 0x64])));
  });
}

test('other files stay as they are', () => {
  const bytes = new TextEncoder().encode(XMP);
  const before = bytes.slice();
  removeLocation(bytes, 'text/xml');
  assert.deepEqual(bytes, before);
});

test('broken photos do not throw', async () => {
  const bytes = await photo('jpeg');
  for (let cut = 0; cut < bytes.length; cut += 7) removeLocation(bytes.slice(0, cut), 'image/jpeg');
});
