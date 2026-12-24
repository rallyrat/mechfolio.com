import { Platform, type ViewStyle } from 'react-native';

import { motion } from './tokens';

/** CSS-only style properties, ignored on native. */
export function webStyle(style: Record<string, unknown>): ViewStyle {
  return Platform.OS === 'web' ? (style as ViewStyle) : {};
}

/** Short colour and opacity feedback. Reduced-motion is handled globally in app/+html.tsx. */
export const colorTransition = webStyle({
  transitionProperty: 'background-color, border-color, color, opacity',
  transitionDuration: `${motion.feedbackMs}ms`,
  transitionTimingFunction: motion.easing,
});

/** react-native-web adds hovered to the Pressable state. */
export type PressState = { pressed: boolean; hovered?: boolean };
