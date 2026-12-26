'use client';

import { useMemo, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';

import { FileListSkeleton } from '@/components/features/files/file-list-skeleton';
import { hasEnded } from '@/components/features/files/file-pages';
import { useFilesSession, useHeldDeletes } from '@/components/features/files/files-provider';
import { FindField } from '@/components/features/files/find-field';
import { ListProblem } from '@/components/features/files/list-problem';
import { MoreSensor } from '@/components/features/files/more-sensor';
import { NamedMessage } from '@/components/features/files/named-message';
import { SidePanel } from '@/components/features/files/side-panel';
import type { PhonePanel } from '@/components/features/files/use-phone-panel';
import { Select } from '@/components/ui/menu';
import { useDebounced } from '@/hooks/use-debounced';
import { dropFile } from '@/hooks/use-files';
import { useNow } from '@/hooks/use-now';
import { dropStaffFile, useStaffFiles, useStaffPeople } from '@/hooks/use-staff-files';
import { recountUploaders } from '@/hooks/use-uploaders';
import type { StaffFile } from '@/lib/contract';

import { StaffPanel } from './staff-panel';
import { StaffRow } from './staff-row';

const TYPING_MS = 250;
const CLOCK_MS = 10_000;
const EVERYONE = 'everyone';

/** The files of everyone, with one of them in a panel next to the list. */
export function StaffFiles({ panel }: { panel: PhonePanel }) {
  const client = useQueryClient();
  const { holdDelete } = useFilesSession();
  const held = useHeldDeletes();
  const now = useNow(CLOCK_MS);
  const people = useStaffPeople();
  const [word, setWord] = useState('');
  const [person, setPerson] = useState(EVERYONE);
  const [pickedId, setPickedId] = useState<string | null>(null);

  const wantedWord = useDebounced(word.trim(), TYPING_MS);
  const list = useStaffFiles({ person: person === EVERYONE ? null : person, word: wantedWord });
  const files = useMemo(
    () =>
      list.data?.pages.flatMap((page) => page.files).filter((file) => !held.includes(file.id) && !hasEnded(file, now)),
    [list.data, held, now]
  );
  const picked = files?.find(({ id }) => id === pickedId);

  function remove(file: StaffFile) {
    if (file.id === pickedId) {
      setPickedId(null);
      panel.close();
    }
    holdDelete({
      id: file.id,
      message: <NamedMessage name={file.name} says='deleted' />,
      path: `/admin/files/${file.id}`,
      onDeleted() {
        dropStaffFile(client, file.id);
        dropFile(client, file.id);
        void recountUploaders(client);
      }
    });
  }

  function loadMore() {
    if (!list.isFetchingNextPage) void list.fetchNextPage();
  }

  return (
    <div className='stack:mt-12 stack:grid-cols-[minmax(0,1fr)_380px] stack:gap-5 roomy:grid-cols-[minmax(0,1fr)_440px] roomy:gap-7 mt-9 grid grid-cols-[minmax(0,1fr)] items-start'>
      <section inert={panel.isOpen} aria-labelledby='staff-files' className='stack:min-h-150 min-w-0'>
        <h2 id='staff-files' className='display-text max-stack:px-1.5 mb-3.5 text-[26px] tracking-[-0.04em]'>
          Everyone&apos;s files
        </h2>
        <div className='mb-3 flex items-center gap-2'>
          <FindField label='Find a file' word={word} onType={setWord} />
          <Select
            label='Uploaded by'
            options={[
              { value: EVERYONE, name: 'Everyone' },
              ...people.map(({ id, name, username }) => ({ value: id, name: username ?? name }))
            ]}
            value={person}
            onPick={setPerson}
            className='h-13 max-w-[40%] flex-none'
          />
        </div>
        <motion.div
          key={`${person} ${wantedWord}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18 }}
          className='relative'
        >
          <ul aria-label="Everyone's files">
            <AnimatePresence initial={false}>
              {files?.map((file) => (
                <motion.li
                  key={file.id}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
                  className='pt-0.5'
                >
                  <StaffRow
                    file={file}
                    now={now}
                    isPicked={file.id === pickedId}
                    onPick={() => {
                      setPickedId(file.id);
                      panel.open();
                    }}
                    onDelete={() => remove(file)}
                  />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {list.isPending && <FileListSkeleton isGrid={false} count={8} />}
          {list.hasNextPage && !list.error && (
            <>
              <MoreSensor key={list.data?.pages.length} onSeen={loadMore} />
              <FileListSkeleton isGrid={false} count={2} />
            </>
          )}
          {list.error && (
            <ListProblem
              problem={list.error}
              returnTo='/admin'
              onRetry={() => void (list.isFetchNextPageError ? list.fetchNextPage() : list.refetch())}
            />
          )}
          {files?.length === 0 && !list.hasNextPage && !list.error && (
            <p className='text-dim px-4.5 py-9'>{wantedWord ? 'Nothing found.' : 'No files yet.'}</p>
          )}
        </motion.div>
      </section>
      <div className='stack:sticky stack:top-5 stack:grid stack:h-[min(calc(100dvh-40px),720px)]'>
        <SidePanel label={picked?.name ?? 'File'} panel={panel} backLabel="Back to everyone's files">
          {picked ? (
            <StaffPanel key={picked.id} file={picked} now={now} onDelete={() => remove(picked)} />
          ) : (
            <p className='text-dim m-auto'>Pick a file</p>
          )}
        </SidePanel>
      </div>
    </div>
  );
}
