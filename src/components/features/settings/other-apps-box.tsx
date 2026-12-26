'use client';

import { useState } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { Box, BoxRow } from '@/components/global/box';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { settingsQuery } from '@/hooks/use-settings';
import { callApi } from '@/lib/api';
import type { SettingsAnswer } from '@/lib/contract';
import { copyText } from '@/lib/copy';

const KEY_START = 5;
const HIDDEN = '•'.repeat(18);

function makeCommand(key: string, address: string) {
  return `curl -F file=@photo.jpg -H "Key: ${key}" ${address}/up`;
}

async function copyAndSay(text: string, says: string) {
  toast((await copyText(text)) ? says : "It wasn't copied. Press Show and copy it yourself.");
}

type OtherAppsBoxProps = { settings: SettingsAnswer | undefined; appUrl: string };

export function OtherAppsBox({ settings, appUrl }: OtherAppsBoxProps) {
  const client = useQueryClient();
  const [isShown, setIsShown] = useState(false);
  const key = settings?.key ?? '';

  const replacing = useMutation({
    mutationFn: () => callApi<SettingsAnswer>('POST', '/settings/key'),
    onSuccess(answer) {
      client.setQueryData(settingsQuery.queryKey, answer);
      setIsShown(true);
      toast('Key replaced');
    },
    onError: (error) => toast(error.message)
  });

  return (
    <Box title='Other apps'>
      <Field
        label='Upload key'
        readOnly
        value={key && (isShown ? key : key.slice(0, KEY_START) + HIDDEN)}
        className='tabular-nums'
        boxClassName='mb-2.5'
      >
        <Button look='bare' size='sm' disabled={!settings} onClick={() => setIsShown(!isShown)}>
          {isShown ? 'Hide' : 'Show'}
        </Button>
        <Button size='sm' disabled={!settings} onClick={() => void copyAndSay(key, 'Key copied')}>
          Copy key
        </Button>
      </Field>
      <BoxRow name='ShareX'>
        <Button asChild size='sm'>
          <a href='/api/settings/sharex' download onClick={() => toast('Downloading uploader.sxcu')}>
            Download config
          </a>
        </Button>
      </BoxRow>
      <BoxRow name='Replace the key' note='Apps using the old one stop working'>
        <Button size='sm' disabled={!settings || replacing.isPending} onClick={() => replacing.mutate()}>
          Replace
        </Button>
      </BoxRow>
      <div className='bg-well mt-1.5 flex items-center gap-3 rounded-[26px] py-1.5 pr-1.5 pl-5'>
        <code className='text-soft min-w-0 flex-1 truncate text-sm leading-5'>
          {makeCommand(isShown ? key : '…', new URL(appUrl).host)}
        </code>
        <Button
          size='sm'
          disabled={!settings}
          onClick={() => void copyAndSay(makeCommand(key, appUrl), 'Command copied')}
        >
          Copy
        </Button>
      </div>
    </Box>
  );
}
