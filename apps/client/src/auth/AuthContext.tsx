import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform } from 'react-native';

import { getAccount } from '@/src/api/account';
import * as authApi from '@/src/api/auth';
import { ApiError, ensureCsrfCookie, getStoredToken, isNativeAuth, setSessionEndedHandler } from '@/src/api/client';
import type { User } from '@/src/api/types';
import { useToast } from '@/src/components/ui/Toast';
import { hasUnsavedWork } from '@/src/hooks/useUnsavedChanges';

type AuthState = {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  isDeveloper: boolean;
  /** The sign-in ended while something typed was still on screen. */
  expired: boolean;
  /** The server didn’t answer at start-up, so we don’t know whether someone is signed in. */
  unreachable: boolean;
  /** Someone chose to sign out, so the next person starts at Home and not on their page. */
  signedOut: boolean;
  /** The page someone asked for when they opened the app. Null once they have been signed in. */
  openedAt: string | null;
};

type AuthContextValue = AuthState & {
  login: (email: string, password: string, remember?: boolean) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
  /** Asks the server again who is signed in, after `unreachable`. */
  retryStart: () => Promise<void>;
  setUser: (user: User | null) => void;
  dismissExpired: () => void;
};

/**
 * The address the app was opened at, read before the router starts. Until the pages are on screen the
 * router can't tell their addresses apart and rewrites the address bar.
 */
const openedAt = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.pathname + window.location.search : null;

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [expired, setExpired] = useState(false);
  const [unreachable, setUnreachable] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [asked, setAsked] = useState(openedAt);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      if (isNativeAuth()) {
        const token = await getStoredToken();
        if (!token) {
          setUser(null);
          return null;
        }
      } else {
        await ensureCsrfCookie();
      }
      const account = await getAccount();
      if (!account.is_active) {
        setUser(null);
        return null;
      }
      setUser(account);
      return account;
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        setUser(null);
        return null;
      }
      throw e;
    }
  }, []);

  const retryStart = useCallback(async () => {
    try {
      await refreshUser();
      setUnreachable(false);
    } catch {
      setUnreachable(true);
    }
  }, [refreshUser]);

  useEffect(() => {
    retryStart().finally(() => setLoading(false));
  }, [retryStart]);

  // The sign-in has expired. With something unsaved on screen, or a save that failed, sign in on top of
  // it (SessionDialog). Otherwise say so and go to the sign-in page.
  const toast = useToast();
  const signedIn = !!user;
  useEffect(() => {
    if (signedIn) setAsked(null);
  }, [signedIn]);
  useEffect(() => {
    if (!signedIn) return;
    setSessionEndedHandler((whileLoading) => {
      if (!whileLoading || hasUnsavedWork()) {
        setExpired(true);
        return;
      }
      setSessionEndedHandler(null);
      setUser(null);
      toast.error('You’ve been signed out. Sign in to carry on.');
    });
    return () => setSessionEndedHandler(null);
  }, [signedIn, toast]);

  const login = useCallback(async (email: string, password: string, remember?: boolean) => {
    if (!isNativeAuth()) {
      await ensureCsrfCookie(true);
    }
    try {
      const result = await authApi.login({ email, password, remember });
      if (!result.user.is_active) {
        throw new ApiError('Account is deactivated.', 403);
      }
      setUser(result.user);
      setExpired(false);
      setSignedOut(false);
      return result.user;
    } catch (e) {
      if (!isNativeAuth() && e instanceof ApiError && e.status === 419) {
        await ensureCsrfCookie(true);
        const retry = await authApi.login({ email, password, remember });
        setUser(retry.user);
        setExpired(false);
        setSignedOut(false);
        return retry.user;
      }
      throw e;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setSignedOut(true);
      setUser(null);
      setExpired(false);
    }
  }, []);

  const dismissExpired = useCallback(() => setExpired(false), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAuthenticated: !!user,
      isDeveloper: user?.role === 'developer',
      expired,
      unreachable,
      signedOut,
      openedAt: asked,
      login,
      logout,
      refreshUser,
      retryStart,
      setUser,
      dismissExpired,
    }),
    [user, loading, expired, unreachable, signedOut, asked, login, logout, refreshUser, retryStart, dismissExpired],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
