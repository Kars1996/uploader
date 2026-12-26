import { cn } from '@/lib/utils';

type FieldProps = React.ComponentProps<'input'> & {
  label: string;
  /** Buttons at the end of the field. */
  children?: React.ReactNode;
  boxClassName?: string;
};

/** A round text field with a hidden label and room for buttons at its end. */
export function Field({ label, children, className, boxClassName, ...props }: FieldProps) {
  return (
    <div
      className={cn(
        'bg-well flex h-13 items-center gap-1.5 rounded-full pr-1.5 pl-4.5 transition-shadow duration-200 focus-within:shadow-[inset_0_0_0_2px_#ffffff26]',
        boxClassName
      )}
    >
      <input
        aria-label={label}
        className={cn(
          'placeholder:text-placeholder h-full min-w-0 flex-1 bg-transparent text-ellipsis outline-none [&::-ms-reveal]:hidden',
          className
        )}
        {...props}
      />
      {children}
    </div>
  );
}
