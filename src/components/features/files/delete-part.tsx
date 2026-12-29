import { Select } from '@/components/ui/menu';
import type { ChangeFileInput, FileItem } from '@/lib/contract';

import { LIFETIME_CHOICES, OPEN_LIMIT_CHOICES, readOpenLimit } from './choices';
import { PanelPart } from './panel-part';

const HALF_SELECT = 'min-w-0 flex-1 justify-between px-3.5';

type DeletePartProps = {
  file: Pick<FileItem, 'lifetime' | 'openLimit'>;
  onChange: (change: Pick<ChangeFileInput, 'lifetime' | 'openLimit'>) => void;
};

/** After how long, and after how many opens, a file is deleted. */
export function DeletePart({ file, onChange }: DeletePartProps) {
  return (
    <PanelPart title='Delete it'>
      <div className='-mx-1 flex gap-2'>
        <Select
          label='Delete it'
          options={LIFETIME_CHOICES}
          value={file.lifetime}
          onPick={(lifetime) => onChange({ lifetime })}
          className={HALF_SELECT}
        />
        <Select
          label='Delete it'
          options={OPEN_LIMIT_CHOICES}
          value={String(file.openLimit)}
          onPick={(limit) => onChange({ openLimit: readOpenLimit(limit) })}
          className={HALF_SELECT}
        />
      </div>
    </PanelPart>
  );
}
