import React, { useRef } from 'react';
import type { TextInput } from 'react-native';

import { TextField } from '@/src/components/ui/TextField';

export const MIN_PASSWORD = 12;

export function checkNewPassword(password: string, confirmation: string) {
  return {
    password: password.length < MIN_PASSWORD ? `Use at least ${MIN_PASSWORD} characters.` : undefined,
    confirmation: password.length >= MIN_PASSWORD && password !== confirmation ? 'The two passwords don’t match.' : undefined,
  };
}

type Props = {
  password: string;
  confirmation: string;
  onPassword: (v: string) => void;
  onConfirmation: (v: string) => void;
  errors: { password?: string; confirmation?: string };
  onSubmit: () => void;
};

/** Used wherever a password is chosen: invitation, reset and account. */
export function NewPasswordFields({ password, confirmation, onPassword, onConfirmation, errors, onSubmit }: Props) {
  const second = useRef<TextInput>(null);
  const left = MIN_PASSWORD - password.length;
  return (
    <>
      <TextField
        label="New password"
        value={password}
        onChangeText={onPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => second.current?.focus()}
        error={errors.password}
        hint={
          password && left > 0
            ? `${left} more character${left === 1 ? '' : 's'} needed.`
            : left <= 0
              ? 'Long enough.'
              : `At least ${MIN_PASSWORD} characters.`
        }
      />
      <TextField
        ref={second}
        label="Repeat new password"
        value={confirmation}
        onChangeText={onConfirmation}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
        error={errors.confirmation}
      />
    </>
  );
}
