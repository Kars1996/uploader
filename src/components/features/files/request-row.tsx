'use client';

import type { MenuAction } from '@/components/ui/menu';
import type { RequestItem } from '@/lib/contract';

import { copyLink } from './files-session';
import { isKeyMissing } from './links';
import { countSent } from './list-entries';
import { RowLink, RowShell } from './row-shell';

type RequestRowProps = {
  request: RequestItem;
  /** Such as "Waiting for 2". */
  says: string;
  isGrid: boolean;
  isPicked: boolean;
  onPick: (key: string) => void;
  onDelete: (request: RequestItem) => void;
};

export function RequestRow({ request, says, isGrid, isPicked, onPick, onDelete }: RequestRowProps) {
  const { id, name, wants } = request;
  const actions: MenuAction[] = [
    ...(isKeyMissing(request) ? [] : [{ name: 'Copy link', onPick: () => void copyLink(request) }]),
    { name: 'Delete', onPick: () => onDelete(request), isDanger: true }
  ];

  return (
    <RowShell
      entryKey={id}
      name={name}
      label={`${countSent(request)}/${wants.length}`}
      picture={null}
      second={says}
      actions={actions}
      isGrid={isGrid}
      isPicked={isPicked}
      onPick={onPick}
    >
      <RowLink name={name} linked={request} audience='anyone' isGrid={isGrid} />
    </RowShell>
  );
}
