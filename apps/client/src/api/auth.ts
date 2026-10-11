import {
  apiRequest,
  deviceNameForLogin,
  isNativeAuth,
  resetCsrfState,
  setStoredToken,
} from './client';
import type { User } from './types';

export type LoginPayload = {
  email: string;
  password: string;
  remember?: boolean;
};

export async function login(payload: LoginPayload): Promise<{ user: User; token?: string }> {
  const body: Record<string, unknown> = {
    email: payload.email.trim(),
    password: payload.password,
    remember: payload.remember ?? false,
  };
  if (isNativeAuth()) {
    body.device_name = deviceNameForLogin();
  }

  const { data } = await apiRequest<{ user: User; token?: string }>('/auth/login', {
    method: 'POST',
    body,
    auth: false,
  });

  if (data.token) {
    await setStoredToken(data.token);
  }

  return data;
}

export async function logout(): Promise<void> {
  try {
    await apiRequest('/auth/logout', { method: 'POST' });
  } catch {
    // Always clear local session even if the server logout fails (e.g. already expired).
  } finally {
    await setStoredToken(null);
    resetCsrfState();
  }
}

export async function forgotPassword(email: string): Promise<string> {
  const { data } = await apiRequest<{ message: string }>('/auth/forgot-password', {
    method: 'POST',
    body: { email: email.trim() },
    auth: false,
  });
  return data.message;
}

export async function resetPassword(payload: {
  token: string;
  email: string;
  password: string;
  password_confirmation: string;
}): Promise<string> {
  const { data } = await apiRequest<{ message: string }>('/auth/reset-password', {
    method: 'POST',
    body: payload,
    auth: false,
  });
  return data.message;
}

export async function fetchInvitation(token: string) {
  const { data } = await apiRequest<{ email: string; name: string; expires_at: string }>(
    `/invitations/${encodeURIComponent(token)}`,
    { auth: false },
  );
  return data;
}

export async function acceptInvitation(payload: {
  token: string;
  password: string;
  password_confirmation: string;
}) {
  const { data } = await apiRequest<{ user: User }>('/invitations/accept', {
    method: 'POST',
    body: payload,
    auth: false,
  });
  return data;
}
