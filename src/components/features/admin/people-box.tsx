'use client';

import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';

import { useFilesSession, useHeldDeletes } from '@/components/features/files/files-provider';
import { ListProblem } from '@/components/features/files/list-problem';
import { NamedMessage } from '@/components/features/files/named-message';
import { Box } from '@/components/global/box';
import { PersonField } from '@/components/global/people-field';
import { Skeleton } from '@/components/ui/skeleton';
import { useLimits } from '@/hooks/use-limits';
import { dropUploader, useAddUploader, useLimitUploader, useUploaders } from '@/hooks/use-uploaders';
import type { Uploader } from '@/lib/contract';

import { PersonRow } from './person-row';

export function PeopleBox() {
  const client = useQueryClient();
  const { holdDelete } = useFilesSession();
  const held = useHeldDeletes();
  const { data: uploaders, error, refetch } = useUploaders();
  const { data: limits } = useLimits();
  const { mutateAsync: addUploader } = useAddUploader();
  const { mutate: limitUploader } = useLimitUploader();
  const shown = uploaders?.filter(({ id }) => !held.includes(id));

  async function invite(value: string) {
    // The removal is still waiting for its Undo, and would take the new invite with it.
    const isLeaving = uploaders?.some((uploader) => uploader.value === value && held.includes(uploader.id));
    if (isLeaving) throw new Error('You just removed them. Use Undo to keep them.');
    await addUploader(value);
  }

  function remove({ id, name, value }: Uploader) {
    holdDelete({
      id,
      message: <NamedMessage name={name ?? value} says='removed' />,
      path: `/admin/uploaders/${id}`,
      onDeleted: () => dropUploader(client, id)
    });
  }

  return (
    <Box title='People'>
      <PersonField action='Invite' onAdd={invite} />
      <div className='mt-3'>
        {error && !uploaders && <ListProblem problem={error} returnTo='/admin' onRetry={() => void refetch()} />}
        {!error && !uploaders && <PeopleSkeleton />}
        {shown?.length === 0 && <p className='text-dim px-1 pt-4 pb-2'>Nobody else can upload yet.</p>}
        <ul aria-label='People who can upload'>
          <AnimatePresence initial={false}>
            {shown?.map((uploader) => (
              <motion.li
                key={uploader.id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
              >
                <PersonRow
                  uploader={uploader}
                  everyoneMb={limits?.storageMb}
                  onLimit={(storageMb) => limitUploader({ id: uploader.id, storageMb })}
                  onRemove={() => remove(uploader)}
                />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </Box>
  );
}

function PeopleSkeleton() {
  return (
    <div role='status' aria-label='Loading people'>
      {['w-24', 'w-32'].map((width) => (
        <div key={width} className='roomy:h-17 max-roomy:items-start max-roomy:pt-3 flex h-28 items-center gap-3.5'>
          <Skeleton className='size-10' />
          <Skeleton className={`max-roomy:mt-3.5 h-3 ${width}`} />
        </div>
      ))}
    </div>
  );
}
