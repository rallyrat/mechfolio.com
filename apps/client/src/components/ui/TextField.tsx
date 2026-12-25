import React, { forwardRef, useId, useState } from 'react';
import { Pressable, StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { EyeIcon, EyeSlashIcon, type Icon, WarningCircleIcon } from '@/src/components/ui/icons';
import { Txt } from '@/src/components/ui/Txt';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, iconSize, radius, spacing, type ThemeColors } from '@/src/theme/tokens';
import { colorTransition } from '@/src/theme/web';

type FieldProps = {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  labelId?: string;
  /** Id for the line of help or error. Give the control the same id through `describedBy`. */
  messageId?: string;
  children: React.ReactNode;
};

/** Ties a control to its line of help or error, so a screen reader reads both. Web only; ignored elsewhere. */
export const describedBy = (messageId: string, message: string | undefined): object =>
  message ? { 'aria-describedby': messageId } : {};

/** Label, control, then one line of help or error. Shared by every kind of input. */
export function Field({ label, required, error, hint, labelId, messageId, children }: FieldProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <Txt variant="label" nativeID={labelId}>
        {label}
        {required ? <Txt variant="label" tone="muted"> (required)</Txt> : null}
      </Txt>
      {children}
      {error ? (
        <View style={styles.message} accessibilityLiveRegion="polite">
          <WarningCircleIcon size={iconSize.sm} color={colors.error} weight="fill" style={styles.messageIcon} />
          <Txt variant="secondary" tone="error" style={styles.messageText} nativeID={messageId}>
            {error}
          </Txt>
        </View>
      ) : hint ? (
        <Txt variant="secondary" tone="muted" nativeID={messageId}>
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

export function inputFrame(
  colors: ThemeColors,
  state: { focused?: boolean; error?: boolean; readOnly?: boolean; hovered?: boolean },
) {
  return {
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: state.error
      ? colors.error
      : state.focused
        ? colors.focus
        : state.readOnly
          ? 'transparent'
          : colors.controlBorder,
    backgroundColor: state.readOnly ? colors.surfaceMuted : colors.surface,
    // Second ring drawn outside the border, so focusing never moves the layout.
    boxShadow: state.focused ? `0 0 0 1px ${state.error ? colors.error : colors.focus}` : undefined,
  };
}

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  icon?: Icon;
  /** Unit or short text at the end of the field, for example km. */
  suffix?: string;
  /** Draws the text in plate lettering, for registrations and VINs. */
  plate?: boolean;
};

export const TextField = forwardRef<TextInput, Props>(function TextField(
  { label, error, hint, required, icon: IconCmp, suffix, plate, testID, secureTextEntry, multiline, editable = true, onFocus, onBlur, ...rest },
  ref,
) {
  const { colors } = useTheme();
  const { controlHeight } = useResponsive();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const uid = useId();
  const slug = rest.nativeID ?? label.replace(/\s+/g, '-').toLowerCase();
  const labelId = `${slug}-label-${uid}`;
  const messageId = `${slug}-message-${uid}`;

  return (
    <Field label={label} required={required} error={error} hint={hint} labelId={labelId} messageId={messageId}>
      <View
        style={[
          styles.frame,
          inputFrame(colors, { focused, error: !!error, readOnly: !editable }),
          { minHeight: Math.max(controlHeight, 44) },
          multiline && styles.frameMultiline,
          colorTransition,
        ]}
      >
        {IconCmp ? <IconCmp size={iconSize.md} color={colors.subtleText} style={styles.leading} /> : null}
        <TextInput
          ref={ref}
          testID={testID ?? `field-${slug}`}
          accessibilityLabel={required ? `${label}, required` : label}
          aria-invalid={error ? true : undefined}
          aria-required={required}
          {...describedBy(messageId, error || hint)}
          placeholderTextColor={colors.subtleText}
          selectionColor={colors.accent}
          editable={editable}
          multiline={multiline}
          secureTextEntry={secureTextEntry && !revealed}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            { color: editable ? colors.text : colors.mutedText },
            multiline && styles.multiline,
            plate && styles.plate,
          ]}
          {...rest}
          // react-native-web only knows the older prop for keeping focus after Enter.
          blurOnSubmit={rest.submitBehavior === 'submit' ? false : undefined}
        />
        {suffix ? (
          <Txt variant="secondary" tone="subtle" style={styles.suffix}>
            {suffix}
          </Txt>
        ) : null}
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            onPress={() => setRevealed((v) => !v)}
            style={styles.reveal}
          >
            {revealed ? (
              <EyeSlashIcon size={iconSize.md} color={colors.mutedText} />
            ) : (
              <EyeIcon size={iconSize.md} color={colors.mutedText} />
            )}
          </Pressable>
        ) : null}
      </View>
    </Field>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  message: { flexDirection: 'row', gap: 6 },
  messageIcon: { marginTop: 2 },
  messageText: { flex: 1 },
  frame: { flexDirection: 'row', alignItems: 'center' },
  frameMultiline: { alignItems: 'stretch' },
  leading: { marginLeft: spacing.md },
  input: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    fontFamily: fontFamily.regular,
    fontSize: 16,
  },
  multiline: { minHeight: 96, lineHeight: 24, textAlignVertical: 'top' },
  plate: { fontFamily: fontFamily.plate, fontSize: 18, letterSpacing: 1 },
  suffix: { paddingRight: spacing.md },
  reveal: { alignSelf: 'stretch', width: 48, alignItems: 'center', justifyContent: 'center' },
});
