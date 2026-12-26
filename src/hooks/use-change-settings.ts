'use client';

import { useInstantChange } from '@/hooks/use-instant-change';
import { settingsQuery } from '@/hooks/use-settings';
import { callApi } from '@/lib/api';
import type { ChangeSettingsInput, SettingsAnswer } from '@/lib/contract';

export function useChangeSettings() {
  return useInstantChange<SettingsAnswer, ChangeSettingsInput>({
    queryKey: settingsQuery.queryKey,
    send: (change) => callApi('PATCH', '/settings', change),
    apply: (settings, change) => ({ ...settings, ...change })
  });
}
