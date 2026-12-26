'use client';

import { usePhonePanel } from '@/components/features/files/use-phone-panel';

import { LimitsBox } from './limits-box';
import { PeopleBox } from './people-box';
import { StaffFiles } from './staff-files';

export function AdminView() {
  const panel = usePhonePanel();

  return (
    <>
      <div
        inert={panel.isOpen}
        className='stack:grid-cols-2 stack:gap-7 grid grid-cols-[minmax(0,1fr)] items-start gap-4'
      >
        <PeopleBox />
        <LimitsBox />
      </div>
      <StaffFiles panel={panel} />
    </>
  );
}
