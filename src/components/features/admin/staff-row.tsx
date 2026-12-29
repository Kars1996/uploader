import { FileFlags } from '@/components/features/files/file-flags';
import { describeLeft } from '@/components/features/files/list-entries';
import { Thumb } from '@/components/features/files/thumb';
import { tileOf } from '@/components/features/share/file-kind';
import { RightClickMenu, type MenuAction } from '@/components/ui/menu';
import type { StaffFile } from '@/lib/contract';
import { plainSize } from '@/lib/crypto/file-key';
import { formatSize } from '@/lib/format';

import { rawAddress } from './raw-address';

type StaffRowProps = {
  file: StaffFile;
  now: number;
  isPicked: boolean;
  onPick: () => void;
  onDelete: () => void;
};

export function StaffRow({ file, now, isPicked, onPick, onDelete }: StaffRowProps) {
  const { id, name, size, encrypted, person } = file;
  const facts = [
    person.username ?? person.name,
    formatSize(encrypted ? plainSize(size) : size),
    describeLeft(file, now)
  ].filter(Boolean);

  const openActions: MenuAction[] = [
    { name: 'Open', onPick: () => void window.open(rawAddress(id), '_blank', 'noopener') },
    { name: 'Download', onPick: () => location.assign(`${rawAddress(id)}?download`) }
  ];

  return (
    <RightClickMenu actions={[...(encrypted ? [] : openActions), { name: 'Delete', onPick: onDelete, isDanger: true }]}>
      <button
        type='button'
        aria-pressed={isPicked}
        onClick={onPick}
        className='stack:aria-pressed:bg-surface hover:bg-hover stack:h-16 stack:gap-x-4 stack:px-3 grid h-17 w-full grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-x-3 rounded-[22px] px-1.5 text-left transition-colors duration-200'
      >
        <Thumb label={tileOf(file)} picture={file.thumb} className='h-11 w-13 rounded-xl' />
        <span className='min-w-0'>
          <span className='block truncate leading-[22px] font-semibold'>
            <bdi>{name}</bdi>
          </span>
          <span className='text-dim flex text-[15px] leading-5'>
            <bdi className='truncate'>{facts[0]}</bdi>
            <span className='flex-none whitespace-pre'>, {facts.slice(1).join(', ')}</span>
          </span>
        </span>
        <FileFlags file={file} />
      </button>
    </RightClickMenu>
  );
}
