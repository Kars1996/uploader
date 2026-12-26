import { Switch as Base } from 'radix-ui';

type SwitchProps = Omit<React.ComponentProps<typeof Base.Root>, 'children' | 'className'> & { label: string };

export function Switch({ label, ...props }: SwitchProps) {
  return (
    <Base.Root
      aria-label={label}
      className='bg-on data-[state=checked]:bg-ink h-9 w-15.5 flex-none rounded-full p-1 transition-colors duration-300 disabled:opacity-40 max-md:h-11 max-md:w-18.5 max-md:p-1.25'
      {...props}
    >
      <Base.Thumb className='ease-move data-[state=checked]:bg-ground block size-7 rounded-full bg-[#8b8b92] transition-[translate,background-color] duration-350 data-[state=checked]:translate-x-6.5 max-md:size-8.5 max-md:data-[state=checked]:translate-x-7.5' />
    </Base.Root>
  );
}
