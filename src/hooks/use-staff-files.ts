'use client';

import { useInfiniteQuery, useQuery, type InfiniteData, type QueryClient } from '@tanstack/react-query';

import { callApi } from '@/lib/api';
import type { StaffFilePage, StaffPerson } from '@/lib/contract';

const LISTS = ['staff-files'];

type StaffFilter = {
  /** Someone's id, or `null` for everyone. */
  person: string | null;
  word: string;
};
type StaffPages = InfiniteData<StaffFilePage, string | null>;

export function useStaffFiles({ person, word }: StaffFilter) {
  return useInfiniteQuery({
    queryKey: [...LISTS, { person, word }],
    queryFn({ pageParam }) {
      const search = new URLSearchParams();
      if (person) search.set('person', person);
      if (word) search.set('word', word);
      if (pageParam) search.set('after', pageParam);
      return callApi<StaffFilePage>('GET', `/admin/files?${search}`);
    },
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.next
  });
}

/** Everyone who has files. */
export function useStaffPeople() {
  const { data = [] } = useQuery({
    queryKey: ['staff-people'],
    queryFn: () => callApi<StaffPerson[]>('GET', '/admin/people')
  });
  return data;
}

/** Takes a deleted file off the screen. */
export function dropStaffFile(client: QueryClient, id: string) {
  client.setQueriesData<StaffPages>(
    { queryKey: LISTS },
    (list) =>
      list && {
        ...list,
        pages: list.pages.map((page) => ({ ...page, files: page.files.filter((file) => file.id !== id) }))
      }
  );
}
