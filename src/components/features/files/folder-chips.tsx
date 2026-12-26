'use client';

import { useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { FaPlus } from 'react-icons/fa6';
import { toast } from 'sonner';

import { RoundButton } from '@/components/ui/button';
import { RightClickMenu } from '@/components/ui/menu';
import { foldersQuery } from '@/hooks/use-folders';
import { callApi } from '@/lib/api';
import type { Folder } from '@/lib/contract';
import { cn } from '@/lib/utils';

import { FILE_DRAG_TYPE } from './file-drag';
import { useFilesSession } from './files-provider';
import { FolderNameField } from './folder-name-field';
import { NamedMessage } from './named-message';

const CHIP =
  'text-dim hover:bg-surface hover:text-ink aria-pressed:bg-on aria-pressed:text-ink h-10 max-w-60 flex-none truncate rounded-full px-3.75 font-medium transition-colors duration-250 select-none';

type FolderChipsProps = {
  /** `null` while they load. */
  folders: Folder[] | null;
  picked: string | null;
  onPick: (folderId: string | null) => void;
  onDropFile: (fileId: string, folder: Folder) => void;
};

export function FolderChips({ folders, picked, onPick, onDropFile }: FolderChipsProps) {
  const client = useQueryClient();
  const { holdDelete } = useFilesSession();
  const [isNaming, setIsNaming] = useState(false);
  const [renamed, setRenamed] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  function change(update: (folders: Folder[]) => Folder[]) {
    client.setQueryData(foldersQuery.queryKey, (old) => old && update(old));
  }

  async function create(name: string) {
    const same = folders?.find((folder) => folder.name === name);
    if (same) return onPick(same.id);
    try {
      const folder = await callApi<Folder>('POST', '/folders', { name });
      change((old) => [...old, folder]);
      onPick(folder.id);
    } catch (error) {
      toast((error as Error).message);
    }
    await client.invalidateQueries(foldersQuery);
  }

  async function rename({ id, name: before }: Folder, name: string) {
    const setName = (next: string) =>
      change((old) => old.map((folder) => (folder.id === id ? { id, name: next } : folder)));
    setName(name);
    try {
      await callApi('PATCH', `/folders/${id}`, { name });
    } catch (error) {
      setName(before);
      toast((error as Error).message);
    }
    await client.invalidateQueries(foldersQuery);
  }

  function remove({ id, name }: Folder) {
    if (picked === id) onPick(null);
    holdDelete({
      id,
      message: <NamedMessage name={name} says='deleted. Its files stay' />,
      path: `/folders/${id}`,
      onDeleted() {
        change((old) => old.filter((folder) => folder.id !== id));
        void client.invalidateQueries({ queryKey: ['files'] });
        void client.invalidateQueries({ queryKey: ['embeds'] });
      }
    });
  }

  function dropProps(folder: Folder) {
    return {
      onDragOver(event: React.DragEvent) {
        if (!event.dataTransfer.types.includes(FILE_DRAG_TYPE)) return;
        event.preventDefault();
        setHovered(folder.id);
      },
      onDragLeave: () => setHovered(null),
      onDrop(event: React.DragEvent) {
        const fileId = event.dataTransfer.getData(FILE_DRAG_TYPE);
        setHovered(null);
        if (!fileId) return;
        event.preventDefault();
        onDropFile(fileId, folder);
      }
    };
  }

  return (
    <div
      role='group'
      aria-label='Folders'
      className='-my-1 -mr-1 -ml-2 flex flex-none [scrollbar-width:none] items-center gap-0.5 overflow-x-auto p-1'
    >
      <button type='button' aria-pressed={picked === null} onClick={() => onPick(null)} className={CHIP}>
        All
      </button>
      {folders?.map((folder) =>
        renamed === folder.id ? (
          <FolderNameField
            key={folder.id}
            name={folder.name}
            onSave={(name) => void rename(folder, name)}
            onClose={() => setRenamed(null)}
          />
        ) : (
          <RightClickMenu
            key={folder.id}
            actions={[
              { name: 'Rename', onPick: () => setRenamed(folder.id), movesFocus: true },
              { name: 'Delete', onPick: () => remove(folder), isDanger: true }
            ]}
          >
            <button
              type='button'
              aria-pressed={picked === folder.id}
              onClick={() => onPick(folder.id)}
              className={cn(CHIP, hovered === folder.id && 'bg-ink text-ground')}
              {...dropProps(folder)}
            >
              {folder.name}
            </button>
          </RightClickMenu>
        )
      )}
      {isNaming && <FolderNameField onSave={(name) => void create(name)} onClose={() => setIsNaming(false)} />}
      {folders && !isNaming && (
        <RoundButton
          label='New folder'
          title='New folder'
          className='text-dim hover:bg-on size-10 bg-transparent'
          onClick={() => setIsNaming(true)}
        >
          <FaPlus />
        </RoundButton>
      )}
    </div>
  );
}
