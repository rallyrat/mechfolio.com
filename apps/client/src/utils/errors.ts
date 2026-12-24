import { ApiError } from '@/src/api/client';

/** Text a mechanic can act on. Server messages pass through; network failures get plain words. */
export function errorMessage(e: unknown, fallback: string): string {
  if (e instanceof ApiError) {
    if (e.status >= 500) return `${fallback} The server had a problem. Try again in a moment.`;
    if (e.status === 429) return 'Too many attempts. Wait a minute, then try again.';
    return e.message || fallback;
  }
  if (e instanceof TypeError) return `${fallback} Check your connection and try again.`;
  return fallback;
}
