import assert from 'node:assert/strict';
import { test } from 'node:test';

import { hasEnded, placeFile, type FilePages } from '@/components/features/files/file-pages';
import type { FileItem } from '@/lib/contract';
import { formatTimeLeft } from '@/lib/format';

const ALL = { folder: null, word: '' };
const HOUR_MS = 3_600_000;

function makeFile(name: string, day: number, folderId: string | null = null) {
  return { id: name, name, folderId, createdAt: `2026-01-0${day}T00:00:00.000Z` } as FileItem;
}

function makePages(files: FileItem[], next: string | null = null): FilePages {
  return { pages: [{ files, next }], pageParams: [null] };
}

function namesIn(pages: FilePages) {
  return pages.pages.flatMap(({ files }) => files.map(({ name }) => name));
}

test('puts a file between the newer and the older ones', () => {
  const pages = makePages([makeFile('new', 5), makeFile('old', 1)]);
  assert.deepEqual(namesIn(placeFile(pages, ALL, makeFile('middle', 3))), ['new', 'middle', 'old']);
});

test('leaves out a file that belongs in a page that is not loaded yet', () => {
  const file = makeFile('oldest', 1);
  assert.deepEqual(namesIn(placeFile(makePages([makeFile('new', 5)], 'more'), ALL, file)), ['new']);
  assert.deepEqual(namesIn(placeFile(makePages([makeFile('new', 5)]), ALL, file)), ['new', 'oldest']);
});

test('only adds a file that the folder and the search allow', () => {
  const file = makeFile('Monaco.jpg', 2, 'cars');
  assert.deepEqual(namesIn(placeFile(makePages([]), { folder: 'cars', word: 'monaco' }, file)), ['Monaco.jpg']);
  assert.deepEqual(namesIn(placeFile(makePages([]), { folder: 'work', word: '' }, file)), []);
  assert.deepEqual(namesIn(placeFile(makePages([]), { folder: null, word: 'london' }, file)), []);
});

test('takes a file out of the folder it left, and keeps its place when it is replaced', () => {
  const pages = makePages([makeFile('one', 3, 'cars'), makeFile('two', 2, 'cars')]);
  const filter = { folder: 'cars', word: '' };
  assert.deepEqual(namesIn(placeFile(pages, filter, makeFile('one', 3, 'work'))), ['two']);
  assert.deepEqual(namesIn(placeFile(pages, filter, makeFile('encrypted', 3, 'cars'), 'one')), ['encrypted', 'two']);
});

test('a file ends when its time is over or its opens are used up', () => {
  const file = { kind: 'file', endsAt: null, openLimit: null, opens: 9 } as const;
  assert.equal(hasEnded(file, 0), false);
  assert.equal(hasEnded({ ...file, openLimit: 5 }, 0), true);
  assert.equal(hasEnded({ ...file, kind: 'secret', openLimit: 5 }, 0), false);
  assert.equal(hasEnded({ ...file, endsAt: new Date(HOUR_MS).toISOString() }, HOUR_MS - 1), false);
  assert.equal(hasEnded({ ...file, endsAt: new Date(HOUR_MS).toISOString() }, HOUR_MS), true);
});

test('says how long is left in one unit', () => {
  assert.equal(formatTimeLeft(1), '1 minute');
  assert.equal(formatTimeLeft(HOUR_MS * 9), '9 hours');
  assert.equal(formatTimeLeft(HOUR_MS * 24 * 7 - 1), '7 days');
});
