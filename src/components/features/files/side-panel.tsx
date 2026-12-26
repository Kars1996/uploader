import { FaArrowLeft } from 'react-icons/fa6';

import type { PhonePanel } from './use-phone-panel';

type SidePanelProps = {
  label: string;
  panel: PhonePanel;
  /** The name of the button that goes back, on a phone. */
  backLabel: string;
  children: React.ReactNode;
};

/** A box next to a list. On a phone it comes in from the right and covers the screen. */
export function SidePanel({ label, panel, backLabel, children }: SidePanelProps) {
  return (
    <aside
      aria-label={label}
      data-open={panel.isOpen}
      className='bg-ground stack:static stack:translate-x-0 stack:rounded-[36px] stack:bg-surface stack:visible stack:transition-none ease-move invisible fixed inset-0 z-60 flex min-h-0 translate-x-full flex-col overflow-hidden transition-[translate,visibility] duration-450 data-[open=true]:visible data-[open=true]:translate-x-0 data-[open=true]:[transition-duration:450ms,0s]'
    >
      <div className='stack:hidden flex h-16 flex-none items-center px-1.5'>
        <button
          type='button'
          ref={panel.backRef}
          aria-label={backLabel}
          onClick={panel.close}
          className='grid size-12 place-items-center rounded-full'
        >
          <FaArrowLeft />
        </button>
      </div>
      {children}
    </aside>
  );
}

/** The part of a panel that scrolls. */
export function PanelBody({ children }: { children: React.ReactNode }) {
  return (
    <div className='stack:p-5 flex min-h-0 flex-1 [scrollbar-width:none] flex-col gap-4.25 overflow-y-auto overscroll-contain px-4 pb-5'>
      {children}
    </div>
  );
}

/** The buttons at the end of a panel, which always stay on the screen. */
export function PanelButtons({ children }: { children: React.ReactNode }) {
  return <div className='stack:px-5 stack:pt-3.5 stack:pb-5 flex flex-none gap-2 px-4 pt-3 pb-6'>{children}</div>;
}
