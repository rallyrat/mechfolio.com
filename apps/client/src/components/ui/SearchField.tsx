import React, { forwardRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { IconButton } from '@/src/components/ui/Button';
import { MagnifyingGlassIcon, XIcon } from '@/src/components/ui/icons';
import { describedBy, inputFrame } from '@/src/components/ui/TextField';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, iconSize, spacing } from '@/src/theme/tokens';
import { colorTransition } from '@/src/theme/web';

type Props = {
  /** Says what can be searched. Doubles as the accessible name. */
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  size?: 'default' | 'large';
  autoFocus?: boolean;
  onSubmit?: () => void;
  invalid?: boolean;
  /** Id of the text that explains what is wrong. */
  messageId?: string;
};

export const SearchField = forwardRef<TextInput, Props>(function SearchField(
  { placeholder, value, onChange, size = 'default', autoFocus, onSubmit, invalid, messageId },
  ref,
) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const large = size === 'large';
  return (
    <View style={[styles.frame, inputFrame(colors, { focused, error: invalid }), { minHeight: large ? 54 : 46 }, colorTransition]}>
      <MagnifyingGlassIcon size={large ? iconSize.lg - 2 : iconSize.md} color={focused ? colors.text : colors.subtleText} />
      <TextInput
        ref={ref}
        testID="search-field"
        accessibilityLabel={placeholder}
        role="searchbox"
        aria-invalid={invalid ? true : undefined}
        {...describedBy(messageId ?? '', messageId)}
        placeholder={placeholder}
        placeholderTextColor={colors.subtleText}
        selectionColor={colors.accent}
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={onSubmit}
        autoFocus={autoFocus}
        autoCorrect={false}
        autoCapitalize="none"
        autoComplete="off"
        returnKeyType="search"
        style={[styles.input, { color: colors.text, fontSize: large ? 17 : 16 }]}
      />
      {value ? <IconButton icon={XIcon} label="Clear search" onPress={() => onChange('')} /> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  frame: { flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.md + 2, paddingRight: 3 },
  input: { flex: 1, minWidth: 0, paddingHorizontal: 10, paddingVertical: 10, fontFamily: fontFamily.regular },
});
