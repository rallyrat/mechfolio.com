import { useCallback, useEffect, useRef, useState } from 'react';

import { createSearchRequestGuard } from '@/src/api/client';
import { search as searchApi } from '@/src/api/search';
import type { SearchResult } from '@/src/api/types';
import { useDebouncedValue } from '@/src/hooks/useDebouncedValue';
import { errorMessage } from '@/src/utils/errors';

/** Search as you type. An empty query returns the vehicles this person opened last. */
export function useSearch(query: string) {
  const debounced = useDebouncedValue(query.trim(), 250);
  const [state, setState] = useState<{ q: string; result: SearchResult } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const guard = useRef(createSearchRequestGuard());

  const run = useCallback(async (q: string) => {
    const { signal, id, isLatest } = guard.current.nextSignal();
    setError(null);
    try {
      const result = await searchApi(q, signal);
      if (isLatest(id)) setState({ q, result });
    } catch (e) {
      if (!isLatest(id) || (e instanceof Error && e.name === 'AbortError')) return;
      setError(errorMessage(e, 'Search didn’t finish.'));
    }
  }, []);

  useEffect(() => {
    run(debounced);
  }, [debounced, run]);

  return {
    /** The query the current result belongs to. */
    q: state?.q ?? '',
    result: state?.result ?? null,
    pending: !error && (state === null || state.q !== query.trim()),
    error,
    reload: useCallback(() => run(debounced), [debounced, run]),
  };
}
