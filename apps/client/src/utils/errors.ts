import { Platform } from 'react-native';

import { ApiError } from '@/src/api/client';

/** Text a mechanic can act on. Server messages pass through; network failures get plain words. */
export function errorMessage(e: unknown, fallback: string): string {
  if (e instanceof ApiError) {
    if (e.status >= 500) return `${fallback} The server had a problem. Try again in a moment.`;
    if (e.status === 429) return 'Too many attempts. Wait a minute, then try again.';
    if (e.status === 401) {
      return Platform.OS === 'web'
        ? 'You’ve been signed out, so this wasn’t saved. Sign in again in another tab, then come back and try again.'
        : 'You’ve been signed out, so this wasn’t saved. Copy anything you need, then sign in again.';
    }
    if (e.status === 404) return 'This record doesn’t exist any more, or the link is wrong.';
    if (e.status === 403 && /unauthorized/i.test(e.message)) return 'Your account isn’t allowed to do this. Ask a manager.';
    return e.message || fallback;
  }
  if (e instanceof TypeError) return `${fallback} Check your connection and try again.`;
  return fallback;
}
