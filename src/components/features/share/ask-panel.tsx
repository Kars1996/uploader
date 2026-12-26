'use client';

import { motion } from 'motion/react';

type AskPanelProps = {
  title: string;
  text?: string;
  /** Seconds before it shows, for a step that is often over at once. */
  delay?: number;
  children?: React.ReactNode;
};

/** What stands in the middle of the page while there is no file to show. */
export function AskPanel({ title, text, delay = 0, children }: AskPanelProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: -16 }}
      animate={{
        opacity: 1,
        y: 0,
        pointerEvents: 'auto',
        transition: { duration: 0.5, delay, ease: [0.32, 0.72, 0, 1] }
      }}
      exit={{ opacity: 0, y: -16, pointerEvents: 'none', transition: { duration: 0.3 } }}
      className='col-start-1 row-start-1 flex w-[min(420px,calc(100vw-32px))] flex-col gap-4 self-center justify-self-center text-center max-[761px]:pb-10'
    >
      <h2 className='display-text text-[38px] leading-[1.02] text-balance min-[761px]:text-[44px]'>{title}</h2>
      {text && <p className='text-soft text-balance'>{text}</p>}
      {children}
    </motion.section>
  );
}
