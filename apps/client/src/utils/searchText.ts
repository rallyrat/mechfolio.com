const kept = new Map<string, string>();

/**
 * Hands text typed into a search to the form that opens next. It can be a name, phone number or
 * email, so only a key goes into the address, which ends up in browser history and server logs.
 */
export function keepSearchText(text: string): string {
  const key = Date.now().toString(36);
  kept.set(key, text);
  return key;
}

export const searchTextFor = (key: string | undefined) => (key ? kept.get(key) : undefined);
