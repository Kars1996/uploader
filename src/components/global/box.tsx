import { cn } from '@/lib/utils';

type BoxProps = { title: string; className?: string; children: React.ReactNode };

/** A titled part of a page, such as "Links" in Settings. */
export function Box({ title, className, children }: BoxProps) {
  return (
    <section className={cn('bg-surface stack:rounded-[36px] stack:p-7 rounded-[30px] px-4.5 py-6', className)}>
      <h2 className='display-text mb-3.5 text-[26px] tracking-[-0.04em]'>{title}</h2>
      {children}
    </section>
  );
}

type BoxRowProps = {
  name: string;
  /** Only when someone needs it to choose. */
  note?: string;
  /** The control at the end. */
  children: React.ReactNode;
};

export function BoxRow({ name, note, children }: BoxRowProps) {
  return (
    <div className='flex min-h-15 items-center gap-3.5 font-medium'>
      <span className='min-w-0 flex-1'>
        {name}
        {note && <small className='text-dim block text-[15px] leading-[1.35] font-normal'>{note}</small>}
      </span>
      {children}
    </div>
  );
}
