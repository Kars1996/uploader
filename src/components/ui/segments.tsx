import { cn } from '@/lib/utils';

type SegmentsProps<Value extends string> = {
  label: string;
  options: readonly { value: Value; name: string }[];
  value: Value;
  onPick: (value: Value) => void;
  className?: string;
};

export function Segments<Value extends string>({ label, options, value, onPick, className }: SegmentsProps<Value>) {
  return (
    <div role='group' aria-label={label} className={cn('bg-well flex gap-1 rounded-full p-1.25', className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type='button'
          aria-pressed={option.value === value}
          onClick={() => onPick(option.value)}
          className='text-dim hover:text-ink aria-pressed:bg-on aria-pressed:text-ink h-10.5 flex-1 rounded-full px-2.5 text-center font-medium whitespace-nowrap transition-colors duration-250'
        >
          {option.name}
        </button>
      ))}
    </div>
  );
}
