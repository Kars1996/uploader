import { FaListUl, FaTableCellsLarge } from 'react-icons/fa6';

import { RoundButton } from '@/components/ui/button';

import { FindField } from './find-field';
import type { View } from './new-upload-settings';

type FindBarProps = {
  word: string;
  onType: (word: string) => void;
  view: View;
  onView: (view: View) => void;
};

export function FindBar({ word, onType, view, onView }: FindBarProps) {
  const viewName = view === 'list' ? 'Show as a grid' : 'Show as a list';

  return (
    <div className='flex gap-2.5'>
      <FindField label='Find a file' word={word} onType={onType} />
      <RoundButton
        label={viewName}
        title={viewName}
        className='size-13 text-[15px]'
        onClick={() => onView(view === 'list' ? 'grid' : 'list')}
      >
        {view === 'list' ? <FaTableCellsLarge /> : <FaListUl />}
      </RoundButton>
    </div>
  );
}
