'use client';

import { ListProblem } from '@/components/features/files/list-problem';
import { Box, BoxRow } from '@/components/global/box';
import { Select } from '@/components/ui/menu';
import { Skeleton } from '@/components/ui/skeleton';
import { changeLimitsInput } from '@/lib/contract';
import { useChangeLimits, useLimits } from '@/hooks/use-limits';

import { FILE_LIMIT_CHOICES, STORAGE_LIMIT_CHOICES } from './limit-choices';

const ROWS = [
  { key: 'fileMb', name: 'Biggest file', choices: FILE_LIMIT_CHOICES },
  { key: 'storageMb', name: 'Storage for each person', choices: STORAGE_LIMIT_CHOICES }
] as const;

export function LimitsBox() {
  const { data: limits, error, refetch } = useLimits();
  const { mutate: change } = useChangeLimits();

  return (
    <Box title='Limits'>
      {error && !limits ? (
        <ListProblem problem={error} returnTo='/admin' onRetry={() => void refetch()} />
      ) : (
        ROWS.map(({ key, name, choices }) => (
          <BoxRow key={key} name={name}>
            {limits ? (
              <Select
                label={name}
                options={choices}
                value={String(limits[key])}
                onPick={(limit) => change(changeLimitsInput.parse({ [key]: Number(limit) }))}
              />
            ) : (
              <Skeleton className='h-11 w-24' />
            )}
          </BoxRow>
        ))
      )}
    </Box>
  );
}
