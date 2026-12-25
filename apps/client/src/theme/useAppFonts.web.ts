/**
 * On the web the fonts are declared in app/+html.tsx and load by themselves: the page is drawn in
 * the system font until they are here, instead of waiting for them on a weak connection.
 */
export const useAppFonts = () => true;
