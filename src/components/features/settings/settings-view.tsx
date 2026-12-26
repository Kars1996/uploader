'use client';

import { ListProblem } from '@/components/features/files/list-problem';
import { Box, BoxRow } from '@/components/global/box';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useChangeSettings } from '@/hooks/use-change-settings';
import { useSettings } from '@/hooks/use-settings';

import { LinksBox } from './links-box';
import { OtherAppsBox } from './other-apps-box';

const COLUMN = 'stack:gap-7 flex min-w-0 flex-col gap-4';

export function SettingsView({ appUrl }: { appUrl: string }) {
  const { data: settings, error, refetch } = useSettings();
  const { mutate: change } = useChangeSettings();

  if (error && !settings) {
    return <ListProblem problem={error} returnTo='/settings' onRetry={() => void refetch()} />;
  }

  function renderSwitch(key: 'removeLocation' | 'copyLink', label: string) {
    if (!settings) return <Skeleton className='h-9 w-15.5' />;
    return <Switch label={label} checked={settings[key]} onCheckedChange={(isOn) => change({ [key]: isOn })} />;
  }

  return (
    <div className='stack:grid-cols-2 stack:gap-7 grid grid-cols-[minmax(0,1fr)] items-start gap-4'>
      <div className={COLUMN}>
        <Box title='New uploads'>
          <BoxRow name='Remove location from photos'>
            {renderSwitch('removeLocation', 'Remove location from photos')}
          </BoxRow>
          <BoxRow name='Copy the link when it finishes'>
            {renderSwitch('copyLink', 'Copy the link when it finishes')}
          </BoxRow>
          <p className='text-dim mt-2 text-[15px] leading-[1.35]'>Admins can open files that aren&apos;t encrypted.</p>
        </Box>
        <LinksBox settings={settings} onChange={change} />
      </div>
      <div className={COLUMN}>
        <OtherAppsBox settings={settings} appUrl={appUrl} />
        <form action='/logout' method='post' className='flex justify-end'>
          <Button type='submit' look='bare'>
            Sign out
          </Button>
        </form>
      </div>
    </div>
  );
}
