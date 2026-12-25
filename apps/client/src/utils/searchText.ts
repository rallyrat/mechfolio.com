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

/** Text that can be put in the Plate field. Names must not end up there, nor phone numbers. */
export const looksLikePlate = (text: string) => {
  const plate = text.toUpperCase().replace(/[\s-]+/g, '');
  return /^[A-Z0-9]{3,12}$/.test(plate) && /[A-Z]/.test(plate) && /\d/.test(plate);
};
