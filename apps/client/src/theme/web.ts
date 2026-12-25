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

/**
 * For lists that cut off what sticks out of them. Rows reach the edge, so their focus ring is drawn
 * inside instead of outside. See [data-edge] in app/+html.tsx.
 */
export const edgeToEdge: object = Platform.OS === 'web' ? { dataSet: { edge: 'true' } } : {};
