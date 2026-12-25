import { useCallback, useRef } from 'react';

const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;

/**
 * A key for the server to recognise the same form sent twice, for example when the reply to the first
 * was lost. It changes with the content, so a corrected form is a new request.
 */
export function useRequestKey() {
  const last = useRef<{ body: string; key: string } | null>(null);
  return useCallback((payload: unknown): string => {
    const body = JSON.stringify(payload);
    if (last.current?.body !== body) last.current = { body, key: newKey() };
    return last.current.key;
  }, []);
}
