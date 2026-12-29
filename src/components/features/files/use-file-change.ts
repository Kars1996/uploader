'use client';

import { useCallback } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import type { ChangeFileInput } from '@/lib/contract';

import { changeFile } from './change-file';

/** Saves settings of one file, and says why when they are refused. */
export function useFileChange(id: string) {
  const client = useQueryClient();

  return useCallback(
    (input: ChangeFileInput) => {
      changeFile(client, id, input).catch((error: Error) => toast(error.message));
    },
    [client, id]
  );
}
