import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/src/components/ui/Button';
import { Txt } from '@/src/components/ui/Txt';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { elevation, radius, spacing } from '@/src/theme/tokens';

type SheetProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
};

/** Centred dialog on larger screens, bottom sheet within thumb reach on phones. */
export function Dialog({ visible, title, onClose, children, footer }: SheetProps) {
  const { colors } = useTheme();
  const { isMobile, height } = useResponsive();
  const insets = useSafeAreaInsets();
  // A phone held sideways.
  const short = height < 480;
  const reduced = useReducedMotion();
  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType={reduced ? 'none' : isMobile ? 'slide' : 'fade'}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.root, isMobile ? styles.rootMobile : styles.rootCentre, short && styles.rootShort, { backgroundColor: colors.scrim }]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          aria-hidden
          tabIndex={-1}
          importantForAccessibility="no"
        />
        <View
          role="dialog"
          aria-label={title}
          accessibilityViewIsModal
          style={[
            styles.card,
            isMobile ? styles.cardMobile : styles.cardCentre,
            short && styles.cardShort,
            { maxHeight: height - insets.top - (short ? spacing.lg : spacing.xxl) },
            elevation.overlay,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Txt variant="heading" level={2}>
            {title}
          </Txt>
          {/* The title and the buttons stay in view when the rest doesn’t fit. */}
          <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer ? <View style={[styles.actions, isMobile && styles.actionsMobile]}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

type Props = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
};

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive,
  loading,
  onConfirm,
  onCancel,
  children,
}: Props) {
  const { isMobile } = useResponsive();
  const confirm = (
    <Button
      key="confirm"
      label={confirmLabel}
      variant={destructive ? 'danger' : 'primary'}
      onPress={onConfirm}
      loading={loading}
      block={isMobile}
    />
  );
  const cancel = <Button key="cancel" label={cancelLabel} variant="secondary" onPress={onCancel} block={isMobile} />;
  return (
    <Dialog visible={visible} title={title} onClose={onCancel} footer={isMobile ? [confirm, cancel] : [cancel, confirm]}>
      <Txt tone="muted">{message}</Txt>
      {children}
    </Dialog>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  rootMobile: { justifyContent: 'flex-end' },
  rootCentre: { justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  card: { gap: spacing.md, borderWidth: 1 },
  cardMobile: {
    padding: spacing.xl,
    paddingBottom: spacing.xxl,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderBottomWidth: 0,
  },
  cardCentre: { width: '100%', maxWidth: 440, padding: spacing.xl, borderRadius: radius.sheet },
  cardShort: { paddingVertical: spacing.md, gap: spacing.sm },
  rootShort: { padding: spacing.sm },
  // The extra 4 px around it leave room for focus rings, which a scroll area cuts off.
  body: { flexGrow: 0, flexShrink: 1, margin: -4 },
  bodyContent: { gap: spacing.md, padding: 4 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginTop: spacing.sm },
  actionsMobile: { flexDirection: 'column' },
});
