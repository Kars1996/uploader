'use client';

import { useEffect, useState } from 'react';

import { PaperClip } from '@/components/global/paper-clip';
import { SecretText } from '@/components/global/secret-text';
import { useText } from '@/hooks/use-text';

const COVERED_MS = 700;

/** A secret on paper. The blocks over its lines slide away by themselves. */
export function SecretView({ name, address }: { name: string; address: string }) {
  const text = useText(address);
  const [isCovered, setIsCovered] = useState(true);

  useEffect(() => {
    if (text === null) return;
    const timer = setTimeout(() => setIsCovered(false), COVERED_MS);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <div className='grid size-full place-items-center'>
      <div className='bg-leaf text-leaf-ink relative w-[min(720px,calc(100vw-40px))] -rotate-[1.2deg] rounded-[26px] shadow-[0_30px_80px_#0009]'>
        <PaperClip className='text-blue absolute -top-8.5 left-6.5 w-12.5 rotate-6 min-[761px]:-top-11 min-[761px]:left-13.5 min-[761px]:w-16' />
        <div
          role='region'
          aria-label={name}
          tabIndex={0}
          className='mt-14 mb-7 max-h-[calc(100svh-400px)] min-h-16 [scrollbar-width:thin] [scrollbar-color:#2b252040_transparent] overflow-y-auto px-5.5 font-mono text-[15px] leading-8 font-medium -outline-offset-2 min-[761px]:mt-15.5 min-[761px]:mb-10 min-[761px]:px-10 min-[761px]:text-lg min-[761px]:leading-[1.95]'
        >
          {text !== null && <SecretText text={text} isCovered={isCovered} />}
        </div>
      </div>
    </div>
  );
}
