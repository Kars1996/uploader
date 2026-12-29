'use client';

import { useEffect, useRef } from 'react';

import { AnimatePresence, motion } from 'motion/react';

import { useMediaQuery } from '@/hooks/use-media-query';
import type { FileItem, Folder, RequestItem } from '@/lib/contract';
import { cn } from '@/lib/utils';

import { FileListSkeleton, GRID } from './file-list-skeleton';
import { describeFile, describeRequest, type Entry } from './list-entries';
import { ListProblem } from './list-problem';
import { ListRow } from './list-row';
import { MoreSensor } from './more-sensor';
import type { View } from './new-upload-settings';
import { RequestRow } from './request-row';

type FileListProps = {
  /** Changes with the folder and the search, so another list never slides in row by row. */
  listKey: string;
  entries: Entry[];
  view: View;
  pickedKey: string | null;
  folders: Folder[];
  now: number;
  /** What to say when there is nothing. */
  emptySays: string;
  isLoading: boolean;
  /** Rows that come with a new page appear at once. A single new row slides in. */
  pageCount: number;
  problem: Error | null;
  hasMore: boolean;
  onMore: () => void;
  onRetry: () => void;
  onPick: (key: string) => void;
  onDelete: (file: FileItem) => void;
  onDeleteRequest: (request: RequestItem) => void;
};

export function FileList(props: FileListProps) {
  const { listKey, entries, view, isLoading, pageCount, problem, hasMore, emptySays } = props;
  const isGrid = view === 'grid';
  const canDrag = useMediaQuery('(pointer: fine)');
  const shownPages = useRef(pageCount);
  const isNewPage = shownPages.current !== pageCount;
  const hidden = isGrid ? { opacity: 0, scale: 0.96 } : { opacity: 0, height: 0 };

  useEffect(() => {
    shownPages.current = pageCount;
  }, [pageCount]);

  return (
    <div className='stack:-mx-3 stack:min-h-0 stack:flex-1 stack:overflow-y-auto stack:px-3 stack:pb-15 stack:[mask-image:linear-gradient(#000_calc(100%-60px),#0000)] stack:[scrollbar-color:var(--color-control-hover)_#0000] stack:[scrollbar-width:thin]'>
      <motion.div
        key={`${listKey} ${view}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.18 }}
        className='relative'
      >
        <ul aria-label='Files' className={cn(isGrid && GRID)}>
          <AnimatePresence initial={false}>
            {entries.map(({ key, file, upload, request }) => (
              <motion.li
                key={key}
                initial={isNewPage ? false : hidden}
                animate={isGrid ? { opacity: 1, scale: 1 } : { opacity: 1, height: 'auto' }}
                exit={hidden}
                transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
                className={cn(!isGrid && 'pt-0.5')}
              >
                {request ? (
                  <RequestRow
                    request={request}
                    says={describeRequest(request, props.now)}
                    isGrid={isGrid}
                    isPicked={key === props.pickedKey}
                    onPick={props.onPick}
                    onDelete={props.onDeleteRequest}
                  />
                ) : (
                  <ListRow
                    entryKey={key}
                    file={file}
                    upload={upload}
                    left={file ? describeFile(file, props.now) : ''}
                    isGrid={isGrid}
                    isPicked={key === props.pickedKey}
                    canDrag={canDrag}
                    folders={props.folders}
                    onPick={props.onPick}
                    onDelete={props.onDelete}
                  />
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {isLoading && <FileListSkeleton isGrid={isGrid} count={8} />}
        {!isLoading && !problem && hasMore && (
          <>
            <MoreSensor key={pageCount} onSeen={props.onMore} />
            <FileListSkeleton isGrid={isGrid} count={2} />
          </>
        )}
        {problem && <ListProblem problem={problem} returnTo='/files' onRetry={props.onRetry} />}
        {!isLoading && !problem && !entries.length && <p className='text-dim px-4.5 py-9'>{emptySays}</p>}
      </motion.div>
    </div>
  );
}
