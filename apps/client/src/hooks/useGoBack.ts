import { type Href, useRouter } from 'expo-router';
import { useCallback } from 'react';

/** Back to where the person came from, or to a sensible parent after opening a direct link. */
export function useGoBack(fallback: string) {
  const router = useRouter();
  return useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace(fallback as Href);
  }, [fallback, router]);
}
