import { useFocusEffect } from 'expo-router';
import { type DependencyList, useCallback, useRef, useState } from 'react';

import { errorMessage } from '@/src/utils/errors';

/**
 * Loads data when the screen gains focus. The first load shows a skeleton; later visits keep the
 * current data on screen and refresh it quietly, so lists are never stale after an edit elsewhere.
 */
export function useResource<T>(fetcher: () => Promise<T>, deps: DependencyList, failure: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(0);
  const loadedKey = useRef<string | null>(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fetchData = useCallback(fetcher, deps);
  const key = JSON.stringify(deps);

  const run = useCallback(async () => {
    const id = ++latest.current;
    const fresh = loadedKey.current !== key;
    if (fresh) {
      setLoading(true);
      setData(null);
    }
    setError(null);
    try {
      const next = await fetchData();
      if (id !== latest.current) return;
      loadedKey.current = key;
      setData(next);
    } catch (e) {
      if (id === latest.current) setError(errorMessage(e, failure));
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, [fetchData, failure, key]);

  useFocusEffect(
    useCallback(() => {
      run();
    }, [run]),
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await run();
    setRefreshing(false);
  }, [run]);

  const retry = useCallback(() => {
    loadedKey.current = null;
    return run();
  }, [run]);

  return { data, setData, error, loading, reload: run, retry, refresh, refreshing };
}
