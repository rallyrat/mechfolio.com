/** Screens that live inside the tab navigator, and so show the tab bar on phones. */
export function isTabRoute(pathname: string): boolean {
  return /^\/(search(\/\d+)?|jobs|vehicles|clients|reminders|more(\/.*)?)$/.test(pathname);
}

const HOME = '/search';

/**
 * Where to go after signing in. The address bar can hold anything, so only pages of this app count:
 * never another site, and never the sign-in pages themselves.
 */
export function pageAfterSignIn(next: unknown): string {
  if (typeof next !== 'string' || next.length > 500 || /[\\\s]/.test(next)) return HOME;
  return /^\/(search|jobs|vehicles|clients|reminders|more)(?=$|[/?])/.test(next) ? next : HOME;
}

/** The sign-in page, remembering the page someone was trying to open. */
export function signInHref(from: string) {
  const next = pageAfterSignIn(from);
  return next === HOME ? '/login' : `/login?next=${encodeURIComponent(next)}`;
}
