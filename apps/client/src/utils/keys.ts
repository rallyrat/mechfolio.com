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
