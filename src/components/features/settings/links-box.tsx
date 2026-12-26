import { Box, BoxRow } from '@/components/global/box';
import { Select } from '@/components/ui/menu';
import { Segments } from '@/components/ui/segments';
import { Skeleton } from '@/components/ui/skeleton';
import type { LinkStyle } from '@/constants';
import type { ChangeSettingsInput, SettingsAnswer } from '@/lib/contract';

const LINK_STYLES: { value: LinkStyle; name: string; example: string }[] = [
  { value: 'short', name: 'Short code', example: 'k7fq9x' },
  { value: 'name', name: 'File name', example: 'monaco.jpg' },
  { value: 'long', name: 'Long code', example: 'k7fq9xacp4wtb6nd' }
];

type LinksBoxProps = {
  settings: SettingsAnswer | undefined;
  onChange: (change: ChangeSettingsInput) => void;
};

export function LinksBox({ settings, onChange }: LinksBoxProps) {
  const [ownHost = ''] = settings?.domains ?? [];
  const host = settings?.domain ?? ownHost;
  const example = LINK_STYLES.find(({ value }) => value === settings?.linkStyle)?.example;

  return (
    <Box title='Links'>
      {settings && settings.domains.length > 1 && (
        <BoxRow name='Domain'>
          <Select
            label='Domain'
            options={settings.domains.map((domain) => ({ value: domain, name: domain }))}
            value={host}
            onPick={(domain) => onChange({ domain: domain === ownHost ? null : domain })}
            className='max-w-[65%]'
          />
        </BoxRow>
      )}
      {settings ? (
        <Segments
          label='Links end with'
          options={LINK_STYLES}
          value={settings.linkStyle}
          onPick={(linkStyle) => onChange({ linkStyle })}
          className='max-stack:[&_button]:px-1.5 mt-1'
        />
      ) : (
        <Skeleton className='bg-well mt-1 h-13' />
      )}
      <p className='text-dim mt-3.5 min-h-6 px-1 wrap-anywhere'>
        {settings && (
          <>
            {host}/<b className='text-ink font-medium'>{example}</b>
          </>
        )}
      </p>
    </Box>
  );
}
