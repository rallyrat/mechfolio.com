import { type DependencyList, useCallback, useState } from 'react';

import type { Paginated } from '@/src/api/types';
import { useToast } from '@/src/components/ui/Toast';
import { useResource } from '@/src/hooks/useResource';
import { errorMessage } from '@/src/utils/errors';

/** A paginated list that grows with "Show more". */
export function usePagedList<T extends { id: number }>(
  fetchPage: (page: number) => Promise<Paginated<T>>,
  deps: DependencyList,
  failure: string,
) {
  const toast = useToast();
  const res = useResource(() => fetchPage(1), deps, failure);
  const [busy, setBusy] = useState(false);
  const { data, setData } = res;

  const loadMore = useCallback(async () => {
    if (!data || busy) return;
    setBusy(true);
    try {
      const next = await fetchPage(data.current_page + 1);
      setData((cur) => {
        if (!cur) return cur;
        const seen = new Set(cur.data.map((i) => i.id));
        return { ...next, data: [...cur.data, ...next.data.filter((i) => !seen.has(i.id))] };
      });
    } catch (e) {
      toast.error(errorMessage(e, 'Couldn’t load more.'));
    } finally {
      setBusy(false);
    }
  }, [busy, data, fetchPage, setData, toast]);

  return {
    ...res,
    items: data?.data ?? null,
    total: data?.total ?? 0,
    hasMore: !!data && data.current_page < data.last_page,
    loadMore,
    loadingMore: busy,
  };
}
