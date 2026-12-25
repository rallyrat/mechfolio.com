import { Platform } from 'react-native';

/**
 * Space for checkboxes, switches, radios and tabs. react-native-web only presses buttons with it,
 * and people using a keyboard expect it on every control.
 */
export function spacePress(onPress: () => void): object {
  if (Platform.OS !== 'web') return {};
  return {
    onKeyDown: (e: { key: string; repeat?: boolean; preventDefault: () => void }) => {
      if (e.key !== ' ') return;
      e.preventDefault(); // Otherwise the page scrolls.
      if (!e.repeat) onPress();
    },
  };
}

type Key = { key: string; currentTarget: unknown; preventDefault: () => void };

/**
 * A group of tabs or radios is one stop for the Tab key, and the arrow keys choose inside it, as in
 * any other program. Spread the result over each option; the options must be direct neighbours.
 */
export function arrowKeys<T>(options: readonly { value: T }[], value: T, onChange: (value: T) => void, disabled?: boolean) {
  const chosen = Math.max(0, options.findIndex((o) => o.value === value));
  return (index: number): object => {
    if (Platform.OS !== 'web') return {};
    return {
      tabIndex: index === chosen && !disabled ? 0 : -1,
      onKeyDown: (e: Key) => {
        if (disabled) return;
        const last = options.length - 1;
        const to: Record<string, number> = {
          ArrowRight: index === last ? 0 : index + 1,
          ArrowLeft: index === 0 ? last : index - 1,
          Home: 0,
          End: last,
          ' ': index,
        };
        const next = to[e.key];
        if (next === undefined) return;
        e.preventDefault(); // Otherwise the page scrolls.
        (e.currentTarget as HTMLElement).parentElement?.querySelectorAll<HTMLElement>(':scope > [role]')[next]?.focus();
        if (options[next].value !== value) onChange(options[next].value);
      },
    };
  };
}
