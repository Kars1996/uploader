'use client';

import { FaDownload } from 'react-icons/fa6';
import { motion } from 'motion/react';
import { toast } from 'sonner';

import { CopyButton } from '@/components/global/copy-button';
import { Button } from '@/components/ui/button';
import type { OpenFile } from '@/lib/contract';
import { plainSize } from '@/lib/crypto/file-key';
import { formatSize } from '@/lib/format';

import { sayPictureCopied } from './copy-picture';
import type { FileKind } from './file-kind';

const FOOTER_BUTTON = 'h-13 flex-1 min-[761px]:h-12 min-[761px]:flex-none';

function noteOf({ kind, size, encrypted, isLast }: OpenFile) {
  if (kind === 'secret') return isLast ? 'Already deleted from Uploader' : 'End-to-end encrypted';
  const facts = [formatSize(encrypted ? plainSize(size) : size)];
  if (encrypted) facts.push('end-to-end encrypted');
  if (isLast) facts.push('already deleted from Uploader');
  return facts.join(', ');
}

async function readPlain(address: string) {
  return new Blob([await (await fetch(address)).text()], { type: 'text/plain' });
}

async function copySecret(address: string) {
  try {
    // Safari only allows this when the clipboard gets the promise during the click.
    await navigator.clipboard.write([new ClipboardItem({ 'text/plain': readPlain(address) })]);
    return true;
  } catch {
    toast("It wasn't copied. Select it and copy it yourself.");
    return false;
  }
}

type FileFooterProps = { file: OpenFile; address: string; saveAddress: string; kind: FileKind };

export function FileFooter({ file, address, saveAddress, kind }: FileFooterProps) {
  const { name } = file;
  const isSecret = file.kind === 'secret';
  const savedName = isSecret && !name.includes('.') ? `${name}.txt` : name;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className='flex min-h-[inherit] flex-wrap items-center gap-2.5 px-4 pt-4 pb-6 min-[761px]:flex-nowrap min-[761px]:px-8 min-[761px]:py-0'
    >
      <p className='mb-1.5 min-w-0 flex-[1_0_100%] leading-[1.35] min-[761px]:mb-0 min-[761px]:flex-1'>
        <b className='block truncate text-lg leading-[1.35] font-semibold'>{name}</b>
        <small className='text-dim text-base leading-[1.35]'>{noteOf(file)}</small>
      </p>
      {kind === 'picture' && (
        <Button className={FOOTER_BUTTON} onClick={() => void sayPictureCopied(address)}>
          Copy picture
        </Button>
      )}
      <Button asChild look={isSecret ? 'plain' : 'solid'} className={FOOTER_BUTTON}>
        <a href={saveAddress} download={savedName} onClick={() => toast(`Downloading ${savedName}`)}>
          <FaDownload /> Download
        </a>
      </Button>
      {isSecret && <CopyButton className={FOOTER_BUTTON} copy={() => copySecret(address)} />}
    </motion.div>
  );
}
