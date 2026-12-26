import { FaXmark } from 'react-icons/fa6';

import { Avatar } from '@/components/global/avatar';
import { RoundButton } from '@/components/ui/button';
import { Select } from '@/components/ui/menu';
import { changeUploaderInput, type Uploader } from '@/lib/contract';
import { formatSize } from '@/lib/format';

import { nameLimit, OWN_STORAGE_CHOICES, SAME_AS_EVERYONE } from './limit-choices';

function describeStorage({ used, storageMb }: Uploader, everyoneMb: number | undefined) {
  const limitMb = storageMb ?? everyoneMb;
  return limitMb ? `${formatSize(used)} of ${nameLimit(limitMb)}` : formatSize(used);
}

type PersonRowProps = {
  uploader: Uploader;
  /** The limit for people without their own. */
  everyoneMb: number | undefined;
  onLimit: (storageMb: Uploader['storageMb']) => void;
  onRemove: () => void;
};

export function PersonRow({ uploader, everyoneMb, onLimit, onRemove }: PersonRowProps) {
  const { value, name, picture, storageMb } = uploader;

  function pickLimit(limit: string) {
    const picked = { storageMb: limit === SAME_AS_EVERYONE ? null : Number(limit) };
    onLimit(changeUploaderInput.parse(picked).storageMb);
  }

  return (
    <div className='roomy:grid-cols-[40px_minmax(0,1fr)_auto_44px] grid grid-cols-[40px_minmax(0,1fr)_44px] items-center gap-x-3.5 gap-y-2 py-3'>
      <Avatar name={name ?? value} picture={picture} />
      <div className='min-w-0' title={name ? `Invited as ${value}` : undefined}>
        <p dir='auto' className='truncate text-left font-medium'>
          {name ?? value}
        </p>
        <p className='text-dim truncate text-[15px] leading-[1.35]'>
          {name ? describeStorage(uploader, everyoneMb) : "Hasn't signed in yet"}
        </p>
      </div>
      <Select
        label={`Storage for ${name ?? value}`}
        options={OWN_STORAGE_CHOICES}
        value={storageMb === null ? SAME_AS_EVERYONE : String(storageMb)}
        onPick={pickLimit}
        className='max-roomy:col-start-2 max-roomy:row-start-2 max-roomy:justify-self-start'
      />
      <RoundButton
        label={`Remove ${name ?? value}`}
        title='Remove. Their files stay.'
        onClick={onRemove}
        className='text-dim hover:text-ink bg-transparent'
      >
        <FaXmark />
      </RoundButton>
    </div>
  );
}
