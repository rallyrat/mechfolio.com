import { Platform } from 'react-native';

/** Takes away the start-up symbol that +html.tsx draws before the app is running. */
export function hideWebBoot() {
  if (Platform.OS === 'web') document.documentElement.dataset.ready = '';
}
