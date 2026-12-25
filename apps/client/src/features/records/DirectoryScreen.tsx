import React, { useState } from 'react';

import type { SearchResult } from '@/src/api/types';
import type { Icon } from '@/src/components/ui/icons';
import { ListFooter } from '@/src/components/ui/ListFooter';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { SearchField } from '@/src/components/ui/SearchField';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/src/components/ui/States';
import type { usePagedList } from '@/src/hooks/usePagedList';
import { useSearch } from '@/src/hooks/useSearch';
import { spacing } from '@/src/theme/tokens';

type Props<T extends { id: number }> = {
  title: string;
  noun: [string, string];
  searchPlaceholder: string;
  add: React.ReactElement;
  /** Switches between lists. */
  tabs?: React.ReactNode;
  /** False for a list that search doesn’t cover. */
  searchable?: boolean;
  list: ReturnType<typeof usePagedList<T>>;
  /** Which part of a search response belongs on this page. */
  matches: (r: SearchResult) => T[];
  empty: { icon: Icon; title: string; message: string };
  render: (items: T[]) => React.ReactNode;
};

/** Browse everything, or narrow it by typing. Shared by Vehicles and Clients. */
export function DirectoryScreen<T extends { id: number }>({ title, noun, searchPlaceholder, add, tabs, searchable = true, list, matches, empty, render }: Props<T>) {
  const [query, setQuery] = useState('');
  const search = useSearch(query);
  const typed = searchable && query.trim().length > 0;
  const found = typed && search.q && search.result ? matches(search.result) : null;

  return (
    <Screen gap={spacing.lg} refreshing={list.refreshing} onRefresh={list.refresh}>
      <ScreenHeader inlineAction title={title} actions={add} />
      {tabs}
      {searchable ? <SearchField placeholder={searchPlaceholder} value={query} onChange={setQuery} /> : null}
      {typed ? (
        search.error ? (
          <ErrorState message={search.error} onRetry={search.reload} />
        ) : !found ? (
          <ListSkeleton rows={4} />
        ) : found.length ? (
          render(found)
        ) : search.pending ? (
          <ListSkeleton rows={2} />
        ) : (
          <EmptyState title={`No ${noun[1]} match “${search.q}”`} message="Try fewer letters, or check the spelling." />
        )
      ) : list.items ? (
        list.items.length ? (
          <>
            {render(list.items)}
            <ListFooter
              shown={list.items.length}
              total={list.total}
              noun={noun}
              hasMore={list.hasMore}
              loading={list.loadingMore}
              onMore={list.loadMore}
            />
          </>
        ) : (
          <EmptyState {...empty} />
        )
      ) : list.error ? (
        <ErrorState message={list.error} onRetry={list.retry} />
      ) : (
        <ListSkeleton rows={8} />
      )}
    </Screen>
  );
}
