'use client';

import { useState } from 'react';

import { toast } from 'sonner';

import { ListProblem } from '@/components/features/files/list-problem';
import { Select } from '@/components/ui/menu';
import { Segments } from '@/components/ui/segments';
import { Skeleton } from '@/components/ui/skeleton';
import { useChangeEmbed, useEmbeds } from '@/hooks/use-embeds';
import { useFiles } from '@/hooks/use-files';
import { useFolders } from '@/hooks/use-folders';
import { embedInput, type Embed, type Viewer } from '@/lib/contract';
import { cn } from '@/lib/utils';

import { DiscordPreview, PreviewMessage } from './discord-preview';
import { EmbedForm } from './embed-form';
import { findPreviewFile, type PreviewKind } from './preview-files';

const ALL = 'all';

const KINDS: { value: PreviewKind; name: string }[] = [
  { value: 'picture', name: 'Picture' },
  { value: 'video', name: 'Video' },
  { value: 'file', name: 'File' }
];

export function EmbedsView({ viewer, host }: { viewer: Viewer; host: string }) {
  const { data: embeds, error, refetch } = useEmbeds();
  const { data: folders = [] } = useFolders();
  const [scope, setScope] = useState(ALL);
  const [kind, setKind] = useState<PreviewKind>('picture');
  const [drafts, setDrafts] = useState<Record<string, Embed>>({});
  const { mutate: change, isPending } = useChangeEmbed();

  const folder = folders.find(({ id }) => id === scope) ?? null;
  const folderId = folder?.id ?? null;
  const key = folderId ?? ALL;
  const { data: list, isPending: isListPending } = useFiles({ folder: folderId, word: '' });

  if (error && !embeds) {
    return <ListProblem problem={error} returnTo='/embeds' onRetry={() => void refetch()} />;
  }

  const own = embeds?.folders.find((one) => one.folderId === folderId)?.embed;
  const embed = drafts[key] ?? own ?? embeds?.all;
  const files = list?.pages.flatMap((page) => page.files) ?? [];
  const file = findPreviewFile({ kind, files, folders, folder, host });

  function dropDraft() {
    setDrafts(({ [key]: _saved, ...others }) => others);
  }

  function save() {
    const checked = embedInput.safeParse(embed);
    if (!checked.success) return toast(checked.error.issues[0]?.message);
    change(
      { folderId, embed: checked.data },
      {
        onSuccess() {
          dropDraft();
          toast(folder ? `Saved for ${folder.name}` : 'Saved for all files');
        }
      }
    );
  }

  function useSame() {
    change(
      { folderId, embed: null },
      {
        onSuccess() {
          dropDraft();
          toast(`${folder?.name} uses the embed for all files`);
        }
      }
    );
  }

  return (
    <>
      {embed ? (
        <EmbedForm
          key={key}
          embed={embed}
          file={file}
          isSaved={!drafts[key]}
          isSaving={isPending}
          hasOwn={Boolean(own)}
          onChange={(part) => setDrafts((all) => ({ ...all, [key]: { ...embed, ...part } }))}
          onSave={save}
          onUseSame={useSame}
        />
      ) : (
        <FormSkeleton />
      )}
      <section aria-label='Preview' className='max-stack:-order-1 flex min-h-0 min-w-0 flex-col gap-3.5'>
        <div className='flex items-stretch justify-between gap-3 max-[481px]:flex-col min-[481px]:items-center'>
          <Select
            label='Embed for'
            options={[{ value: ALL, name: 'All files' }, ...folders.map(({ id, name }) => ({ value: id, name }))]}
            value={key}
            onPick={setScope}
            className='min-w-0 max-[481px]:h-12 max-[481px]:justify-between'
          />
          <Segments
            label='Preview with'
            options={KINDS}
            value={kind}
            onPick={setKind}
            className='bg-surface stack:flex-none stack:[&_button]:px-4.5 flex-1 max-[481px]:flex-none'
          />
        </div>
        <DiscordPreview>
          {embed && !isListPending && <PreviewMessage viewer={viewer} embed={embed} file={file} kind={kind} />}
        </DiscordPreview>
      </section>
    </>
  );
}

const PART_LOOKS = ['h-13', 'h-12', 'h-12', 'h-19 rounded-[22px]', 'h-13', 'h-11'];

function FormSkeleton() {
  return (
    <div
      role='status'
      aria-label='Loading the embed'
      className='bg-surface stack:self-start stack:px-6 flex flex-col gap-4 rounded-[36px] px-4 py-6'
    >
      {PART_LOOKS.map((look, index) => (
        <div key={index}>
          <Skeleton className='mt-1.5 mb-3.5 ml-1 h-3 w-24' />
          <Skeleton className={cn('bg-well', look)} />
        </div>
      ))}
      <Skeleton className='mt-3 ml-auto h-12 w-22' />
    </div>
  );
}
