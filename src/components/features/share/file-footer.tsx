'use client';

import { FaDownload } from 'react-icons/fa6';
import { motion } from 'motion/react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import type { OpenFile } from '@/lib/contract';
import { plainSize } from '@/lib/crypto/file-key';
import { formatSize } from '@/lib/format';

import { sayPictureCopied } from './copy-picture';
import type { FileKind } from './file-kind';

function noteOf({ size, encrypted, isLast }: OpenFile) {
  const facts = [formatSize(encrypted ? plainSize(size) : size)];
  if (encrypted) facts.push('end-to-end encrypted');
  if (isLast) facts.push('already deleted from Uploader');
  return facts.join(', ');
}

type FileFooterProps = { file: OpenFile; address: string; saveAddress: string; kind: FileKind };

export function FileFooter({ file, address, saveAddress, kind }: FileFooterProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className='flex min-h-[inherit] flex-wrap items-center gap-2.5 px-4 pt-4 pb-6 min-[761px]:flex-nowrap min-[761px]:px-8 min-[761px]:py-0'
    >
      <p className='mb-1.5 min-w-0 flex-[1_0_100%] leading-[1.35] min-[761px]:mb-0 min-[761px]:flex-1'>
        <b className='block truncate text-lg leading-[1.35] font-semibold'>{file.name}</b>
        <small className='text-dim text-base leading-[1.35]'>{noteOf(file)}</small>
      </p>
      {kind === 'picture' && (
        <Button
          className='h-13 flex-1 min-[761px]:h-12 min-[761px]:flex-none'
          onClick={() => void sayPictureCopied(address)}
        >
          Copy picture
        </Button>
      )}
      <Button asChild look='solid' className='h-13 flex-1 min-[761px]:h-12 min-[761px]:flex-none'>
        <a href={saveAddress} download={file.name} onClick={() => toast(`Downloading ${file.name}`)}>
          <FaDownload /> Download
        </a>
      </Button>
    </motion.div>
  );
}
