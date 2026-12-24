/** Screens that live inside the tab navigator, and so show the tab bar on phones. */
export function isTabRoute(pathname: string): boolean {
  return /^\/(search(\/\d+)?|jobs|vehicles|clients|reminders|more(\/.*)?)$/.test(pathname);
}
