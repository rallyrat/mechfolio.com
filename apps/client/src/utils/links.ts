import { type Href, useRouter } from 'expo-router';
import { type GestureResponderEvent, Platform } from 'react-native';

/**
 * Props that turn a Pressable into a real link on the web (open in new tab, copy address, status
 * bar) while still navigating in-app on a plain click and on native.
 */
export function useLinkProps() {
  const router = useRouter();
  return (href: string, options?: { mode?: 'push' | 'replace' | 'navigate' | 'dismissTo' }) => ({
    ...(Platform.OS === 'web' ? { href } : null),
    accessibilityRole: 'link' as const,
    onPress: (e: GestureResponderEvent) => {
      const click = e as unknown as { metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean; preventDefault?: () => void };
      if (Platform.OS === 'web') {
        if (click.metaKey || click.ctrlKey || click.shiftKey) return;
        click.preventDefault?.();
      }
      router[options?.mode ?? 'push'](href as Href);
    },
  });
}
