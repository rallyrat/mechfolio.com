import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { ApiEnvelope, ApiErrorBody } from './types';

const TOKEN_KEY = 'mechfolio_auth_token';

export function getApiOrigin(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv && fromEnv.length > 0) {
    return fromEnv.replace(/\/$/, '');
  }
  return 'http://127.0.0.1:8000';
}

export function apiUrl(path: string): string {
  const base = `${getApiOrigin()}/api`;
  return path.startsWith('/') ? `${base}${path}` : `${base}/${path}`;
}

export function sanctumCsrfUrl(): string {
  return `${getApiOrigin()}/sanctum/csrf-cookie`;
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;
  code?: string;
  /** With `possible_duplicate` and `plate_taken`: the records that are already there. */
  matches?: unknown[];

  constructor(message: string, status: number, errors?: Record<string, string[]>, code?: string, matches?: unknown[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
    this.code = code;
    this.matches = matches;
  }

  get isVersionConflict(): boolean {
    return this.status === 409 || this.code === 'version_conflict';
  }
}

export function isNativeAuth(): boolean {
  return Platform.OS !== 'web';
}

let csrfReady = false;
let csrfPromise: Promise<void> | null = null;

export async function ensureCsrfCookie(force = false): Promise<void> {
  if (Platform.OS !== 'web') return;
  if (!force && csrfReady) return;
  if (csrfPromise) return csrfPromise;
  csrfPromise = (async () => {
    const response = await fetch(sanctumCsrfUrl(), {
      method: 'GET',
      credentials: 'include',
    });
    csrfReady = response.ok;
  })().finally(() => {
    csrfPromise = null;
  });
  return csrfPromise;
}

export function resetCsrfState(): void {
  csrfReady = false;
}

export async function getStoredToken(): Promise<string | null> {
  if (!isNativeAuth()) return null;
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setStoredToken(token: string | null): Promise<void> {
  if (!isNativeAuth()) return;
  if (token) {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } else {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }
}

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[2]) : null;
}

async function buildHeaders(jsonBody: boolean, extra?: HeadersInit): Promise<Headers> {
  const headers = new Headers(extra);
  if (jsonBody && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('Accept', 'application/json');
  if (Platform.OS === 'web') {
    const xsrf = getCookie('XSRF-TOKEN');
    if (xsrf) {
      headers.set('X-XSRF-TOKEN', xsrf);
    }
  } else {
    const token = await getStoredToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }
  return headers;
}

/** The answer to GET /account that the page asked for before the app had loaded (app/+html.tsx). Used once. */
async function takeEarlyAccount(): Promise<Response | null> {
  if (typeof window === 'undefined') return null;
  const page = window as { __account?: Promise<Response | null> };
  const early = page.__account;
  page.__account = undefined;
  const response = (await early) ?? null;
  return response && (response.ok || response.status === 401) ? response : null;
}

let onSessionEnded: ((whileLoading: boolean) => void) | null = null;

/** Called when a request shows that the sign-in is no longer valid: while loading data, or while saving. */
export function setSessionEndedHandler(handler: ((whileLoading: boolean) => void) | null): void {
  onSessionEnded = handler;
}

export type RequestOptions = {
  method?: string;
  body?: unknown;
  formData?: FormData;
  signal?: AbortSignal;
  auth?: boolean;
  /** Lets the server recognise the same create request sent twice. */
  requestKey?: string;
};

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiEnvelope<T>> {
  const { method = 'GET', body, formData, signal, auth = true, requestKey } = options;

  // Reading needs no CSRF token, so opening the app doesn’t wait for one.
  if (auth && Platform.OS === 'web' && method !== 'GET') {
    await ensureCsrfCookie();
  }

  const send = async () => {
    const init: RequestInit = {
      method,
      headers: await buildHeaders(body !== undefined && !formData, requestKey ? { 'Idempotency-Key': requestKey } : undefined),
      signal,
      credentials: Platform.OS === 'web' ? 'include' : 'omit',
    };
    if (formData) init.body = formData;
    else if (body !== undefined) init.body = JSON.stringify(body);
    return fetch(apiUrl(path), init);
  };

  const early = method === 'GET' && path === '/account' ? await takeEarlyAccount() : null;
  let response = early ?? (await send());
  // The CSRF cookie outlived its session. Nothing was processed, so one retry with a new one is safe.
  if (response.status === 419 && Platform.OS === 'web') {
    await ensureCsrfCookie(true);
    response = await send();
  }
  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/')) onSessionEnded?.(method === 'GET');
    const errBody = (parsed ?? { message: response.statusText }) as ApiErrorBody;
    throw new ApiError(
      errBody.message || 'Request failed',
      response.status,
      errBody.errors,
      errBody.code,
      errBody.matches,
    );
  }

  if (parsed && typeof parsed === 'object' && 'data' in parsed) {
    return parsed as ApiEnvelope<T>;
  }

  return { data: parsed as T };
}

export function deviceNameForLogin(): string {
  const slug = Constants.expoConfig?.slug ?? 'mechfolio';
  const platform = Platform.OS;
  const model = Constants.deviceName ?? 'device';
  return `${slug}-${platform}-${model}`.slice(0, 255);
}

/** Debounced search helper: returns a function that aborts stale in-flight requests. */
export function createSearchRequestGuard() {
  let seq = 0;
  let controller: AbortController | null = null;

  return {
    nextSignal(): { signal: AbortSignal; isLatest: (id: number) => boolean; id: number } {
      controller?.abort();
      controller = new AbortController();
      const id = ++seq;
      return {
        signal: controller.signal,
        id,
        isLatest: (checkId: number) => checkId === seq,
      };
    },
    cancel() {
      controller?.abort();
    },
  };
}
