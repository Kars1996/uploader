'use client';

import { useRef } from 'react';

import { FaCheck, FaChevronDown } from 'react-icons/fa6';
import { ContextMenu, DropdownMenu } from 'radix-ui';

import { cn } from '@/lib/utils';

const PANEL =
  'menu-motion z-80 min-w-50 max-h-[min(420px,80vh)] overflow-auto rounded-[22px] bg-menu p-1.5 shadow-[0_24px_60px_#000b,inset_0_0_0_1px_#ffffff12] [scrollbar-width:none]';
const ITEM =
  'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-2xl px-3.5 font-medium whitespace-nowrap outline-none select-none data-highlighted:bg-white/7 sm:min-h-11';

export type MenuAction = {
  name: string;
  onPick: () => void;
  isDanger?: boolean;
  /** Runs once the menu is gone, because the menu holds the focus until then. */
  movesFocus?: boolean;
};

type RightClickMenuProps = { actions: MenuAction[]; children: React.ReactNode };

/** A menu for a right click, or a long press on a phone. The child must take a ref. */
export function RightClickMenu({ actions, children }: RightClickMenuProps) {
  const afterClose = useRef<(() => void) | null>(null);

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>{children}</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content
          collisionPadding={12}
          className={PANEL}
          onCloseAutoFocus={(event) => {
            if (!afterClose.current) return;
            event.preventDefault();
            afterClose.current();
            afterClose.current = null;
          }}
        >
          {actions.map((action) => (
            <ContextMenu.Item
              key={action.name}
              onSelect={() => {
                if (action.movesFocus) afterClose.current = action.onPick;
                else action.onPick();
              }}
              className={cn(ITEM, action.isDanger && 'text-danger')}
            >
              <span className='max-w-70 truncate'>{action.name}</span>
            </ContextMenu.Item>
          ))}
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}

type SelectProps<Value extends string> = {
  label: string;
  options: readonly { value: Value; name: string }[];
  value: Value;
  onPick: (value: Value) => void;
  className?: string;
};

export function Select<Value extends string>({ label, options, value, onPick, className }: SelectProps<Value>) {
  const picked = options.find((option) => option.value === value);
  const trigger = useRef<HTMLButtonElement>(null);
  const isPointer = useRef(false);

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        ref={trigger}
        aria-label={`${label}: ${picked?.name ?? ''}`}
        className={cn(
          'group bg-control hover:bg-control-hover data-[state=open]:bg-control-hover inline-flex h-11 items-center gap-2.25 rounded-full px-4 font-medium whitespace-nowrap transition-colors duration-250',
          className
        )}
      >
        <span className='truncate'>{picked?.name}</span>
        <FaChevronDown className='text-dim flex-none text-[10px] transition-transform duration-300 ease-out group-data-[state=open]:rotate-180' />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align='start'
          sideOffset={8}
          collisionPadding={12}
          className={PANEL}
          onPointerDown={() => (isPointer.current = true)}
          onKeyDown={() => (isPointer.current = false)}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            // Without this the browser draws a focus ring after a click.
            trigger.current?.focus({ focusVisible: !isPointer.current } as FocusOptions);
          }}
        >
          <DropdownMenu.RadioGroup value={value} onValueChange={(next) => onPick(next as Value)}>
            {options.map((option) => (
              <DropdownMenu.RadioItem key={option.value} value={option.value} className={ITEM}>
                <span className='flex-1'>{option.name}</span>
                <DropdownMenu.ItemIndicator>
                  <FaCheck className='text-xs' />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
