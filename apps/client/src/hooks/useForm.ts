import { useCallback, useState } from 'react';

import { ApiError } from '@/src/api/client';
import { errorMessage } from '@/src/utils/errors';
import { fieldErrors } from '@/src/utils/format';

type Errors<T> = Partial<Record<keyof T, string>>;

/** Values, per-field errors and dirty state for one form. */
export function useForm<T extends Record<string, unknown>>(initial: T) {
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<Errors<T>>({});
  const [error, setError] = useState<string | null>(null);

  const set = useCallback(
    <K extends keyof T>(key: K) =>
      (value: T[K]) => {
        setValues((v) => ({ ...v, [key]: value }));
        setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
      },
    [],
  );

  /** Load server values; the form counts as unchanged afterwards. */
  const reset = useCallback((next: T) => {
    setValues(next);
    setSaved(next);
    setErrors({});
    setError(null);
  }, []);

  /** Returns true when there is nothing to fix. */
  const check = useCallback((next: Errors<T>) => {
    const found = Object.values(next).filter(Boolean).length;
    setErrors(next);
    setError(found ? (found === 1 ? 'One field needs your attention.' : `${found} fields need your attention.`) : null);
    return found === 0;
  }, []);

  /** Show what the server rejected. `alias` maps API names to form names where they differ. */
  const fail = useCallback((e: unknown, fallback: string, alias: Record<string, keyof T> = {}) => {
    if (e instanceof ApiError && e.errors) {
      const mapped: Errors<T> = {};
      for (const [k, message] of Object.entries(fieldErrors(e.errors))) mapped[alias[k] ?? (k as keyof T)] = message;
      setErrors(mapped);
    }
    setError(errorMessage(e, fallback));
  }, []);

  return {
    values,
    set,
    reset,
    check,
    fail,
    errors,
    error,
    setError,
    dirty: JSON.stringify(values) !== JSON.stringify(saved),
  };
}

/** Trimmed text, or undefined when empty: the API treats a missing optional field as not given. */
export const optional = (s: string) => s.trim() || undefined;
export const nullable = (s: string) => s.trim() || null;
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
/** Whole number typed with or without group separators. */
export const wholeNumber = (s: string) => {
  const clean = s.replace(/[\s\u00a0.,]/g, '');
  return clean === '' ? undefined : /^\d+$/.test(clean) ? Number(clean) : NaN;
};
