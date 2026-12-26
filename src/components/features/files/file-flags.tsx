import { FaKey, FaLock, FaUserGroup } from 'react-icons/fa6';

import type { FileItem } from '@/lib/contract';
import { cn } from '@/lib/utils';

type FileFlagsProps = { file: Pick<FileItem, 'encrypted' | 'audience'>; className?: string };

/** Icons for what keeps a file closed: encryption, a password or a guest list. */
export function FileFlags({ file, className }: FileFlagsProps) {
  const flags = [
    { isOn: file.encrypted, says: 'End-to-end encrypted', Icon: FaLock },
    { isOn: file.audience === 'password', says: 'Needs a password', Icon: FaKey },
    { isOn: file.audience === 'invited', says: 'Invited people only', Icon: FaUserGroup }
  ].filter(({ isOn }) => isOn);

  return (
    <span className={cn('text-dim flex justify-end gap-3 text-[14px]', className)}>
      {flags.map(({ says, Icon }) => (
        <span key={says} role='img' aria-label={says} title={says}>
          <Icon aria-hidden />
        </span>
      ))}
    </span>
  );
}
