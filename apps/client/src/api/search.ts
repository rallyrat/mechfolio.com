import { apiRequest } from './client';
import type { SearchResult } from './types';

export async function search(query: string, signal?: AbortSignal): Promise<SearchResult> {
  const q = query.trim();
  const path = q ? `/search?q=${encodeURIComponent(q)}` : '/search';
  const { data } = await apiRequest<SearchResult>(path, { signal });
  return data;
}
