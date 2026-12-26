import { Slider as Base } from 'radix-ui';

type SliderProps = {
  label: string;
  /** The value in words, for a screen reader. */
  says: string;
  value: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  disabled?: boolean;
};

export function Slider({ label, says, value, onChange, ...props }: SliderProps) {
  return (
    <Base.Root
      value={[value]}
      onValueChange={([next]) => onChange(next!)}
      className='relative flex h-11 min-w-0 flex-1 cursor-pointer touch-none items-center select-none data-disabled:pointer-events-none data-disabled:opacity-45'
      {...props}
    >
      <Base.Track className='relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/20'>
        <Base.Range className='bg-ink absolute h-full rounded-full' />
      </Base.Track>
      <Base.Thumb aria-label={label} aria-valuetext={says} className='bg-ink block size-4 rounded-full' />
    </Base.Root>
  );
}
