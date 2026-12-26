'use client';

import { Toaster as Base } from 'sonner';

/** Show a message with `toast('Link copied')` from `sonner`. */
export function Toaster() {
  return (
    <Base
      position='bottom-center'
      offset={28}
      mobileOffset={{ bottom: 88 }}
      visibleToasts={1}
      className='max-md:inset-x-4! max-md:w-auto! max-md:transform-none! max-md:[--offset-bottom:88px]!'
      style={{ '--width': '480px' } as React.CSSProperties}
      toastOptions={{
        unstyled: true,
        duration: 2600,
        classNames: {
          toast:
            'inset-x-0 mx-auto flex min-h-13 font-sans w-fit! max-w-full items-center gap-4 rounded-[26px] bg-ink px-6 py-3 text-center font-medium text-ground shadow-[0_20px_50px_#000a] has-[[data-button]]:py-1.5 has-[[data-button]]:pr-1.5',
          content: 'min-w-0',
          actionButton:
            'h-10 flex-none rounded-full bg-ground px-4 text-[15px] text-ink transition-colors duration-250 hover:bg-control'
        }
      }}
    />
  );
}
