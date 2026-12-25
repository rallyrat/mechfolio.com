/**
 * Makes the small web fonts in public/assets/fonts from the full ones in node_modules. Run it after
 * changing a font or its weights, and put the result in a new folder (v2, v3…): browsers keep these
 * files for a year.
 *
 *   npm install --no-save subset-font && node scripts/subset-fonts.mjs public/assets/fonts/v1
 */
import fs from 'node:fs';
import path from 'node:path';

import subsetFont from 'subset-font';

const out = process.argv[2];
if (!out) throw new Error('Say where to write the fonts, for example public/assets/fonts/v1');

// Keep in step with the unicode-range values in src/theme/webFonts.ts.
const BASIC = [[0x20, 0x7e]];
const LATIN = [
  ...BASIC, [0xa0, 0xff], [0x131], [0x152, 0x153], [0x2c6], [0x2da], [0x2dc], [0x2010, 0x2015], [0x2018, 0x201e],
  [0x2020, 0x2022], [0x2026], [0x2030], [0x2032, 0x2033], [0x2039, 0x203a], [0x2044], [0x20ac], [0x2122],
  [0x2190, 0x2193], [0x2212], [0x2215],
];
const EXTENDED = [[0x100, 0x130], [0x132, 0x151], [0x154, 0x17f], [0x218, 0x21b], [0x1e80, 0x1e85], [0x1e9e]];
const FONTS = [
  ['hanken-grotesk/400Regular/HankenGrotesk_400Regular.ttf', 'hanken-400', LATIN],
  ['hanken-grotesk/500Medium/HankenGrotesk_500Medium.ttf', 'hanken-500', LATIN],
  ['hanken-grotesk/600SemiBold/HankenGrotesk_600SemiBold.ttf', 'hanken-600', LATIN],
  ['hanken-grotesk/700Bold/HankenGrotesk_700Bold.ttf', 'hanken-700', LATIN],
  // Plates and VINs: letters and digits only.
  ['barlow-semi-condensed/600SemiBold/BarlowSemiCondensed_600SemiBold.ttf', 'barlow-600', BASIC],
];

const textOf = (ranges) =>
  ranges.flatMap(([from, to = from]) => Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i))).join('');

fs.mkdirSync(out, { recursive: true });
for (const [file, name, latin] of FONTS) {
  const font = fs.readFileSync(path.join('node_modules/@expo-google-fonts', file));
  const rest = LATIN.filter((range) => !latin.includes(range));
  for (const [part, ranges] of [['latin', latin], ['ext', [...rest, ...EXTENDED]]]) {
    const small = await subsetFont(font, textOf(ranges), { targetFormat: 'woff2' });
    fs.writeFileSync(path.join(out, `${name}-${part}.woff2`), small);
    console.log(name, part, small.length);
  }
}
for (const family of ['hanken-grotesk', 'barlow-semi-condensed']) {
  fs.copyFileSync(`node_modules/@expo-google-fonts/${family}/LICENSE_FONT`, path.join(out, `LICENSE-${family}.txt`));
}
