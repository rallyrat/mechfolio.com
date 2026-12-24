import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { Client, SearchResult, Vehicle } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { SearchField } from '@/src/components/ui/SearchField';
import { Field } from '@/src/components/ui/TextField';
import { Txt } from '@/src/components/ui/Txt';
import { ClientRow, VehicleRow } from '@/src/features/records/rows';
import { useSearch } from '@/src/hooks/useSearch';
import { useTheme } from '@/src/theme/ThemeProvider';
import { radius, spacing } from '@/src/theme/tokens';

type PickerProps<T> = {
  label: string;
  placeholder: string;
  value: T | null;
  onChange: (value: T | null) => void;
  error?: string;
  required?: boolean;
  itemsOf: (r: SearchResult) => T[];
  renderRow: (item: T, nav: { onPress?: () => void }) => React.ReactElement;
  keyOf: (item: T) => number;
  /** Offered when nothing matches. */
  createLabel: string;
  onCreate: (query: string) => void;
  /** Shown before typing, e.g. recent vehicles. */
  emptyHint?: string;
};

/** Find an existing record by typing. Replaces asking for internal ID numbers. */
function RecordPicker<T>(p: PickerProps<T>) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const { result, pending, error, reload, q } = useSearch(query);

  if (p.value) {
    return (
      <Field label={p.label} error={p.error}>
        <View style={[styles.selected, { backgroundColor: colors.surfaceMuted }]}>
          <View style={styles.fill}>{p.renderRow(p.value, {})}</View>
          <Button label="Change" variant="ghost" onPress={() => p.onChange(null)} />
        </View>
      </Field>
    );
  }

  const items = result ? p.itemsOf(result) : [];
  const typed = query.trim().length > 0;
  return (
    <Field label={p.label} error={p.error} required={p.required}>
      <SearchField placeholder={p.placeholder} value={query} onChange={setQuery} />
      {error ? (
        <View style={styles.none}>
          <Txt variant="secondary" tone="error" style={styles.fill}>
            {error}
          </Txt>
          <Button label="Try again" variant="secondary" onPress={reload} />
        </View>
      ) : items.length ? (
        <View style={styles.results}>
          {items.slice(0, 6).map((it, i) => (
            <View key={p.keyOf(it)} style={i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }}>
              {p.renderRow(it, { onPress: () => p.onChange(it) })}
            </View>
          ))}
        </View>
      ) : pending ? (
        typed ? (
          <ActivityIndicator color={colors.mutedText} style={styles.spinner} />
        ) : null
      ) : typed ? (
        <View style={styles.none}>
          <Txt variant="secondary" tone="muted" style={styles.fill}>
            Nothing matches “{q}”.
          </Txt>
          <Button label={p.createLabel} variant="secondary" onPress={() => p.onCreate(q)} />
        </View>
      ) : p.emptyHint ? (
        <Txt variant="secondary" tone="muted">
          {p.emptyHint}
        </Txt>
      ) : null}
    </Field>
  );
}

type Shared<T> = Pick<PickerProps<T>, 'value' | 'onChange' | 'error' | 'required' | 'onCreate'> & { label?: string };

export function ClientPicker({ label = 'Owner', exclude, ...rest }: Shared<Client> & { exclude?: number }) {
  return (
    <RecordPicker<Client>
      {...rest}
      label={label}
      placeholder="Client name, phone or email"
      itemsOf={(r) => r.clients.filter((c) => c.id !== exclude)}
      renderRow={(c, nav) => <ClientRow client={c} {...nav} />}
      keyOf={(c) => c.id}
      createLabel="Add new client"
    />
  );
}

export function VehiclePicker({ label = 'Vehicle', ...rest }: Shared<Vehicle>) {
  return (
    <RecordPicker<Vehicle>
      {...rest}
      label={label}
      placeholder="Plate, make, model or VIN"
      itemsOf={(r) => (r.recent_vehicles.length ? r.recent_vehicles : r.vehicles)}
      renderRow={(v, nav) => <VehicleRow vehicle={v} {...nav} />}
      keyOf={(v) => v.id}
      createLabel="Add new vehicle"
      emptyHint="Search by plate to find the vehicle."
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  selected: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.control, paddingRight: spacing.xs },
  // Rows run to the edges of the panel instead of drawing a box inside it.
  results: { marginHorizontal: -spacing.lg, marginBottom: -spacing.sm },
  none: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs },
  spinner: { alignSelf: 'flex-start', padding: spacing.sm },
});
