import React, { useId, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, IconButton } from '@/src/components/ui/Button';
import { Dialog } from '@/src/components/ui/ConfirmDialog';
import { CalendarBlankIcon, CaretLeftIcon, CaretRightIcon } from '@/src/components/ui/icons';
import { describedBy, Field, inputFrame } from '@/src/components/ui/TextField';
import { Txt } from '@/src/components/ui/Txt';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { iconSize, radius, spacing } from '@/src/theme/tokens';
import { colorTransition, type PressState } from '@/src/theme/web';
import { markInvalid } from '@/src/utils/focus';
import { addDaysIso, formatDate, todayIso } from '@/src/utils/format';

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const iso = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

type Props = {
  label: string;
  /** YYYY-MM-DD, as the API expects. */
  value: string;
  onChange: (iso: string) => void;
  error?: string;
  hint?: string;
  required?: boolean;
};

/**
 * Shows DD/MM/YYYY on every device. Browser date inputs follow the computer's locale, which can turn
 * 04/03 into 3 April on a US-configured workshop PC.
 */
export function DateField({ label, value, onChange, error, hint, required }: Props) {
  const { colors } = useTheme();
  const { controlHeight } = useResponsive();
  const [open, setOpen] = useState(false);
  const messageId = `date-message-${useId()}`;
  const choose = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <Field label={label} error={error} hint={hint} required={required} messageId={messageId}>
      <Pressable
        testID={`field-${label.replace(/\s+/g, '-').toLowerCase()}`}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value ? formatDate(value) : 'not set'}`}
        accessibilityHint="Opens a calendar"
        {...describedBy(messageId, error || hint)}
        {...(error ? markInvalid : null)}
        onPress={() => setOpen(true)}
        style={[styles.field, inputFrame(colors, { error: !!error, focused: open }), { minHeight: Math.max(controlHeight, 44) }]}
      >
        <Txt tone={value ? 'default' : 'subtle'}>{value ? formatDate(value) : 'Choose a date'}</Txt>
        <CalendarBlankIcon size={iconSize.md} color={colors.mutedText} />
      </Pressable>
      <Dialog
        visible={open}
        title={label}
        onClose={() => setOpen(false)}
        footer={[
          <Button key="y" label="Yesterday" variant="secondary" onPress={() => choose(addDaysIso(todayIso(), -1))} style={styles.quick} />,
          <Button key="t" label="Today" variant="secondary" onPress={() => choose(todayIso())} style={styles.quick} />,
        ]}
      >
        {open ? <Calendar value={value} onChoose={choose} /> : null}
      </Dialog>
    </Field>
  );
}

function Calendar({ value, onChoose }: { value: string; onChoose: (iso: string) => void }) {
  const { colors } = useTheme();
  const today = todayIso();
  const start = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : today;
  const [cursor, setCursor] = useState({ y: Number(start.slice(0, 4)), m: Number(start.slice(5, 7)) - 1 });

  const weeks = useMemo(() => {
    const offset = (new Date(cursor.y, cursor.m, 1).getDay() + 6) % 7;
    const count = new Date(cursor.y, cursor.m + 1, 0).getDate();
    const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
    while (cells.length < 42) cells.push(null);
    return Array.from({ length: 6 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
  }, [cursor]);

  const shift = (by: number) => {
    const d = new Date(cursor.y, cursor.m + by, 1);
    setCursor({ y: d.getFullYear(), m: d.getMonth() });
  };

  return (
    <View>
      <View style={styles.monthRow}>
        <IconButton icon={CaretLeftIcon} label="Previous month" onPress={() => shift(-1)} />
        <Txt variant="bodyStrong" accessibilityLiveRegion="polite">
          {MONTHS[cursor.m]} {cursor.y}
        </Txt>
        <IconButton icon={CaretRightIcon} label="Next month" onPress={() => shift(1)} />
      </View>
      <View style={styles.week} aria-hidden>
        {WEEKDAYS.map((d) => (
          <View key={d} style={styles.day}>
            <Txt variant="caption" tone="subtle">
              {d}
            </Txt>
          </View>
        ))}
      </View>
      {weeks.map((week, w) => (
        <View key={w} style={styles.week}>
          {week.map((d, i) => {
            if (!d) return <View key={i} style={styles.day} />;
            const date = iso(cursor.y, cursor.m, d);
            const selected = date === value;
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={`${d} ${MONTHS[cursor.m]} ${cursor.y}`}
                accessibilityState={{ selected }}
                onPress={() => onChoose(date)}
                style={(state) => [
                  styles.day,
                  {
                    backgroundColor: selected
                      ? colors.accent
                      : (state as PressState).hovered || state.pressed
                        ? colors.surfaceMuted
                        : 'transparent',
                    borderColor: date === today && !selected ? colors.controlBorder : 'transparent',
                  },
                  colorTransition,
                ]}
              >
                <Txt variant="label" maxFontSizeMultiplier={1.3} style={selected && { color: colors.onAccent }}>
                  {d}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md },
  quick: { flex: 1 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs },
  week: { flexDirection: 'row' },
  day: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: 'transparent',
  },
});
