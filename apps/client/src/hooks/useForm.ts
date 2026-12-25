import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError } from '@/src/api/client';
import { errorMessage } from '@/src/utils/errors';
import { focusFirstError } from '@/src/utils/focus';
import { fieldErrors } from '@/src/utils/format';

type Errors<T> = Partial<Record<keyof T, string>>;

/** What someone else saved in a field that was also changed here. */
function theirChange(theirs: unknown): string {
  if (typeof theirs === 'boolean') return `Someone else turned this ${theirs ? 'on' : 'off'}. Saving keeps your choice.`;
  const text = String(theirs ?? '').trim();
  return text ? `Someone else changed this to “${text}”. Saving keeps what you typed.` : 'Someone else cleared this. Saving keeps what you typed.';
}

/** Values, per-field errors and dirty state for one form. */
export function useForm<T extends Record<string, unknown>>(initial: T) {
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [errors, setErrors] = useState<Errors<T>>({});
  const [error, setError] = useState<string | null>(null);
  // After an answer from the server, React draws the errors later than a timer would run.
  const [refused, setRefused] = useState(0);
  useEffect(() => {
    if (refused) focusFirstError();
  }, [refused]);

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

  const now = useRef({ values, saved });
  useEffect(() => {
    now.current = { values, saved };
  });

  /**
   * Someone else saved this record first. Takes over their version but keeps what was typed here, and
   * marks the fields that both changed with the other person's value. Returns how many there are.
   */
  const merge = useCallback((theirs: T): number => {
    const { values: mine, saved: before } = now.current;
    const next = { ...theirs };
    const marks: Errors<T> = {};
    for (const key of Object.keys(theirs) as (keyof T)[]) {
      if (mine[key] === before[key]) continue;
      next[key] = mine[key];
      if (theirs[key] !== before[key] && theirs[key] !== mine[key]) marks[key] = theirChange(theirs[key]);
    }
    setValues(next);
    setSaved(theirs);
    setErrors(marks);
    return Object.keys(marks).length;
  }, []);

  /** Returns true when there is nothing to fix. */
  const check = useCallback((next: Errors<T>) => {
    const found = Object.values(next).filter(Boolean).length;
    setErrors(next);
    setError(found ? (found === 1 ? 'One field needs your attention.' : `${found} fields need your attention.`) : null);
    if (found) focusFirstError();
    return found === 0;
  }, []);

  /** Show what the server rejected. `alias` maps API names to form names where they differ. */
  const fail = useCallback((e: unknown, fallback: string, alias: Record<string, keyof T> = {}) => {
    if (e instanceof ApiError && e.errors) {
      const mapped: Errors<T> = {};
      for (const [k, message] of Object.entries(fieldErrors(e.errors))) mapped[alias[k] ?? (k as keyof T)] = message;
      setErrors(mapped);
      setRefused((n) => n + 1);
    }
    setError(errorMessage(e, fallback));
  }, []);

  return {
    values,
    set,
    reset,
    merge,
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

/** Shown above a form after `merge`. */
export const conflictMessage = (record: string, clashes: number) =>
  clashes
    ? `Someone else changed this ${record} too. What you typed is kept. Check the marked ${clashes === 1 ? 'field' : 'fields'}, then save again.`
    : `Someone else changed this ${record}. Their changes are shown and what you typed is kept. Check it, then save again.`;

/**
 * Whole number, typed plainly or in groups of three: 56123, 56 123, 56.123, 56,123.
 * Anything else, such as the decimal in 56123.7, is NaN: guessing could save ten times the mileage.
 */
export const wholeNumber = (s: string) => {
  const text = s.trim();
  if (text === '') return undefined;
  return /^\d+$/.test(text) || /^\d{1,3}([\s.,’'])\d{3}(\1\d{3})*$/.test(text) ? Number(text.replace(/\D/g, '')) : NaN;
};
const MAX_READING = 9_999_999;

/** What is wrong with a typed mileage, if anything. The server has the same limit. */
export function checkReading(s: string): string | undefined {
  const reading = wholeNumber(s);
  if (Number.isNaN(reading)) return 'Enter a whole number, like 56123.';
  return reading !== undefined && reading > MAX_READING ? 'Enter a reading up to 9,999,999.' : undefined;
}
