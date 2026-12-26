import { Slot } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const buttonStyles = cva(
  'inline-flex items-center justify-center gap-2.5 rounded-full font-medium whitespace-nowrap transition-[background-color,color,opacity,scale] duration-250 active:scale-97 disabled:pointer-events-none disabled:opacity-45 [&_svg]:text-[14px]',
  {
    variants: {
      look: {
        plain: 'bg-control hover:bg-control-hover',
        solid: 'bg-ink text-ground font-semibold hover:bg-white',
        bare: 'text-dim hover:bg-control-hover hover:text-ink',
        danger: 'text-danger hover:bg-control-hover'
      },
      size: {
        sm: 'h-10 px-4 text-[15px]',
        md: 'h-12 px-5',
        lg: 'h-14 px-6'
      }
    },
    defaultVariants: { look: 'plain', size: 'md' }
  }
);

type ButtonProps = React.ComponentProps<'button'> & VariantProps<typeof buttonStyles> & { asChild?: boolean };

export function Button({ look, size, asChild, className, type = 'button', ...props }: ButtonProps) {
  const classes = cn(buttonStyles({ look, size }), className);
  if (asChild) return <Slot.Root className={classes} {...props} />;
  return <button type={type} className={classes} {...props} />;
}

type RoundButtonProps = React.ComponentProps<'button'> & { label: string };

/** A round button with only an icon. */
export function RoundButton({ label, className, type = 'button', ...props }: RoundButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        'bg-control hover:bg-control-hover grid size-11 flex-none place-items-center rounded-full transition-colors duration-250 disabled:opacity-45',
        className
      )}
      {...props}
    />
  );
}
