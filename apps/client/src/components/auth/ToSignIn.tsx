import { Redirect, usePathname } from 'expo-router';
import React, { useState } from 'react';
import { Platform } from 'react-native';

import { useAuth } from '@/src/auth/AuthContext';
import { signInHref } from '@/src/utils/routes';

/** Sends someone to the sign-in page, which brings them back here afterwards. */
export function ToSignIn() {
  const { signedOut, openedAt } = useAuth();
  const pathname = usePathname();
  // Once: while the redirect runs, the address is already the sign-in page’s.
  const [href] = useState(() => {
    if (signedOut) return '/login';
    return signInHref(openedAt ?? (Platform.OS === 'web' ? window.location.pathname + window.location.search : pathname));
  });
  return <Redirect href={href} />;
}
