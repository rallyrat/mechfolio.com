import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, type TextInput, View } from 'react-native';

import type { SearchResult } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { CarIcon, PlusIcon } from '@/src/components/ui/icons';
import { ListGroup, Section } from '@/src/components/ui/List';
import { Screen } from '@/src/components/ui/Screen';
import { SearchField } from '@/src/components/ui/SearchField';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/src/components/ui/States';
import { TextLink } from '@/src/components/ui/TextLink';
import { Txt } from '@/src/components/ui/Txt';
import { NextServices, OpenJobs } from '@/src/features/home/WorkshopSections';
import { useWorkshop } from '@/src/features/home/useWorkshop';
import { MoreMatches } from '@/src/features/records/MoreMatches';
import { ClientRow, VehicleRow } from '@/src/features/records/rows';
import { useSearch } from '@/src/hooks/useSearch';
import { spacing } from '@/src/theme/tokens';
import { keepSearchText } from '@/src/utils/searchText';

type Props = {
  /** Set when shown beside the record it opens (desktop). */
  pane?: boolean;
  selectedVehicleId?: number;
};

/** Press / anywhere to jump to search, like most tools people keep open all day. */
function useSlashToFocus(ref: React.RefObject<TextInput | null>) {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
      if (e.key !== '/' || typing || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      ref.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ref]);
}

export function SearchPanel({ pane, selectedVehicleId }: Props) {
  const inputRef = useRef<TextInput>(null);
  const [query, setQuery] = useState('');
  const search = useSearch(query);
  const { reload } = search;
  const typed = query.trim().length > 0;
  useSlashToFocus(inputRef);

  // Recents and job badges change while other screens are open.
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) first.current = false;
      else reload();
    }, [reload]),
  );

  const vehicleHref = (id: number) => (pane ? `/search/${id}` : `/vehicles/${id}`);

  return (
    <Screen gap={spacing.lg}>
      <Txt variant="title" level={1}>
        {pane ? 'Find a vehicle' : 'Workshop'}
      </Txt>
      <SearchField
        ref={inputRef}
        size="large"
        placeholder={pane ? 'Plate, client, phone or VIN' : 'Plate, client, phone or VIN'}
        value={query}
        onChange={setQuery}
      />
      {typed ? (
        <Results query={query.trim()} search={search} vehicleHref={vehicleHref} selectedVehicleId={selectedVehicleId} />
      ) : (
        <>
          <QuickActions pane={pane} />
          {pane ? null : <MobileBoard />}
          <Recents search={search} vehicleHref={vehicleHref} selectedVehicleId={selectedVehicleId} limit={pane ? 20 : 6} />
        </>
      )}
    </Screen>
  );
}

function QuickActions({ pane }: { pane?: boolean }) {
  const router = useRouter();
  return (
    <View style={styles.actions}>
      {pane ? null : <Button label="New job" icon={PlusIcon} onPress={() => router.push('/jobs/new')} style={styles.grow} />}
      <Button label={pane ? 'Add vehicle' : 'Vehicle'} accessibilityLabel="Add vehicle" icon={PlusIcon} variant="secondary" onPress={() => router.push('/vehicles/new')} style={styles.grow} />
      <Button label={pane ? 'Add client' : 'Client'} accessibilityLabel="Add client" icon={PlusIcon} variant="secondary" onPress={() => router.push('/clients/new')} style={styles.grow} />
    </View>
  );
}

function MobileBoard() {
  const workshop = useWorkshop();
  return (
    <>
      <OpenJobs workshop={workshop} limit={4} />
      <NextServices limit={3} />
    </>
  );
}

type ListProps = {
  search: ReturnType<typeof useSearch>;
  vehicleHref: (id: number) => string;
  selectedVehicleId?: number;
};

function Recents({ search, vehicleHref, selectedVehicleId, limit }: ListProps & { limit: number }) {
  // Clearing the field briefly leaves the previous search in `result`; it has no recents.
  const vehicles = search.q === '' ? search.result?.recent_vehicles : undefined;
  if (search.error) return <ErrorState message={search.error} onRetry={search.reload} />;
  return (
    <Section title="Recently opened" action={<TextLink label="All vehicles" href="/vehicles" />}>
      {!vehicles ? (
        <ListSkeleton rows={5} />
      ) : vehicles.length ? (
        <ListGroup>
          {vehicles.slice(0, limit).map((v) => (
            <VehicleRow key={v.id} vehicle={v} href={vehicleHref(v.id)} selected={selectedVehicleId === v.id} />
          ))}
        </ListGroup>
      ) : (
        <EmptyState
          icon={CarIcon}
          title="No vehicles opened yet"
          message="Search for a plate, or add the first client and their vehicle."
        />
      )}
    </Section>
  );
}

function Results({ query, search, vehicleHref, selectedVehicleId }: ListProps & { query: string }) {
  const { result, q, pending, error, reload } = search;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!result || !q) return <ListSkeleton rows={4} />;
  const { vehicles, clients } = result;

  if (!vehicles.length && !clients.length) {
    return pending ? <ListSkeleton rows={2} /> : <NoMatches query={query} result={result} />;
  }
  return (
    <View style={[styles.results, pending && styles.stale]} accessibilityLiveRegion="polite">
      {vehicles.length ? (
        <Section title="Vehicles">
          <ListGroup>
            {vehicles.map((v) => (
              <VehicleRow key={v.id} vehicle={v} href={vehicleHref(v.id)} selected={selectedVehicleId === v.id} />
            ))}
          </ListGroup>
          {result.vehicles_has_more ? <MoreMatches shown={vehicles.length} /> : null}
        </Section>
      ) : null}
      {clients.length ? (
        <Section title="Clients">
          <ListGroup>
            {clients.map((c) => (
              <ClientRow key={c.id} client={c} href={`/clients/${c.id}`} />
            ))}
          </ListGroup>
          {result.clients_has_more ? <MoreMatches shown={clients.length} /> : null}
        </Section>
      ) : null}
    </View>
  );
}

function NoMatches({ query, result }: { query: string; result: SearchResult }) {
  const router = useRouter();
  const plate = result.looks_like_plate ? (result.suggested_plate ?? query) : null;
  const addClient = (
    <Button
      key="client"
      label="Add client"
      icon={PlusIcon}
      variant={plate ? 'secondary' : 'primary'}
      onPress={() => router.push({ pathname: '/clients/new', params: plate ? {} : { search: keepSearchText(query) } })}
    />
  );
  return (
    <EmptyState
      title={`Nothing matches “${query}”`}
      message={
        plate
          ? 'This plate isn’t registered yet. Add the vehicle, or check for a typing mistake.'
          : 'Try part of the plate, a surname or a phone number.'
      }
      action={
        plate ? (
          <>
            <Button
              label={`Add vehicle ${plate}`}
              icon={PlusIcon}
              onPress={() => router.push({ pathname: '/vehicles/new', params: { plate: keepSearchText(plate) } })}
            />
            {addClient}
          </>
        ) : (
          addClient
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.sm },
  // Sized by their labels first, so none wraps on a 320 px phone.
  grow: { flexGrow: 1, flexBasis: 'auto', paddingHorizontal: spacing.xs },
  results: { gap: spacing.xl },
  stale: { opacity: 0.55 },
});
