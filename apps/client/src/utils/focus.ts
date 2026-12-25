import { Platform } from 'react-native';

const WRONG = '[aria-invalid="true"], [data-invalid="true"]';

/** For a field that isn’t a text box: aria-invalid isn’t allowed on a button. */
export const markInvalid: object = Platform.OS === 'web' ? { dataSet: { invalid: 'true' } } : {};

/**
 * Puts the cursor in the first field that needs attention, after the errors have been drawn.
 * Pages lower in the stack stay in the document, so only fields that can be seen count.
 */
export function focusFirstError() {
  if (Platform.OS !== 'web') return;
  setTimeout(() => {
    const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"]');
    const root = dialogs[dialogs.length - 1] ?? document;
    const field = [...root.querySelectorAll<HTMLElement>(WRONG)].find((el) => el.getClientRects().length > 0);
    field?.focus({ preventScroll: true });
    // The label above it and the message below it should be on screen too.
    field?.scrollIntoView({ block: 'center' });
  }, 0);
}
