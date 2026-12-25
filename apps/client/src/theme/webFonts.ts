import { fontNames } from './tokens';

const BASIC = 'U+0020-007E';
const LATIN =
  'U+00A0-00FF, U+0131, U+0152-0153, U+02C6, U+02DA, U+02DC, U+2010-2015, U+2018-201E, U+2020-2022, U+2026, U+2030, U+2032-2033, U+2039-203A, U+2044, U+20AC, U+2122, U+2190-2193, U+2212, U+2215';
const EXTENDED = 'U+0100-0130, U+0132-0151, U+0154-017F, U+0218-021B, U+1E80-1E85, U+1E9E';

const face = (family: string, file: string, basic: string, extended: string) =>
  [
    ['latin', basic],
    ['ext', extended],
  ]
    .map(
      ([part, range]) =>
        `@font-face { font-family: '${family}'; src: url('/assets/fonts/v1/${file}-${part}.woff2') format('woff2'); font-display: swap; unicode-range: ${range}; }`,
    )
    .join('\n');

const hanken = (family: string, file: string) => face(family, file, `${BASIC}, ${LATIN}`, EXTENDED);

/**
 * Small copies of the brand fonts, made by scripts/subset-fonts.mjs. The second file of each, with
 * letters such as ċ, ġ, ħ and ż, is only fetched when a page has one of them.
 */
export const webFonts = [
  hanken(fontNames.regular, 'hanken-400'),
  hanken(fontNames.medium, 'hanken-500'),
  hanken(fontNames.semibold, 'hanken-600'),
  hanken(fontNames.bold, 'hanken-700'),
  face(fontNames.plate, 'barlow-600', BASIC, `${LATIN}, ${EXTENDED}`),
].join('\n');
