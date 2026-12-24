import { type DependencyList, useCallback, useEffect, useRef, useState } from 'react';

import type { Paginated } from '@/src/api/types';
import { useToast } from '@/src/components/ui/Toast';
import { useResource } from '@/src/hooks/useResource';
import { errorMessage } from '@/src/utils/errors';

function join<T extends { id: number }>(pages: Paginated<T>[]): Paginated<T> {
  const seen = new Set<number>();
  const data = pages.flatMap((p) => p.data).filter((i) => !seen.has(i.id) && seen.add(i.id));
  return { ...pages[pages.length - 1], data };
}

/**
 * A paginated list that grows with "Show more". Coming back to the screen refreshes every page that
 * was open, so the list keeps its length. A different filter or search starts at the first page.
 */
export function usePagedList<T extends { id: number }>(
  fetchPage: (page: number) => Promise<Paginated<T>>,
  deps: DependencyList,
  failure: string,
) {
  const toast = useToast();
  const key = JSON.stringify(deps);
  const open = useRef({ key, pages: 1 });

  const fetchOpen = async () => {
    if (open.current.key !== key) open.current = { key, pages: 1 };
    const first = await fetchPage(1);
    const count = Math.min(open.current.key === key ? open.current.pages : 1, first.last_page);
    const rest = await Promise.all(Array.from({ length: count - 1 }, (_, i) => fetchPage(i + 2)));
    return join([first, ...rest]);
  };

  const res = useResource(fetchOpen, deps, failure);
  const [busy, setBusy] = useState(false);
  const { data, setData } = res;
  const shownKey = useRef(key);
  useEffect(() => {
    shownKey.current = key;
  }, [key]);

  const loadMore = useCallback(async () => {
    if (!data || busy) return;
    setBusy(true);
    try {
      const next = await fetchPage(data.current_page + 1);
      // The filter changed while this page was loading: it belongs to a list that is gone.
      if (shownKey.current !== key) return;
      open.current = { key, pages: next.current_page };
      setData((cur) => (cur ? join([cur, next]) : cur));
    } catch (e) {
      toast.error(errorMessage(e, 'Couldn’t load more.'));
    } finally {
      setBusy(false);
    }
  }, [busy, data, fetchPage, key, setData, toast]);

  return {
    ...res,
    items: data?.data ?? null,
    total: data?.total ?? 0,
    hasMore: !!data && data.current_page < data.last_page,
    loadMore,
    loadingMore: busy,
  };
}
