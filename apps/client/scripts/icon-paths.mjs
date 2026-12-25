/**
 * Writes src/components/ui/iconPaths.ts: the outlines of the icons in icons.tsx, in the weights the
 * app uses. Phosphor's own components carry all six weights, three times as much to download.
 *
 *   node scripts/icon-paths.mjs
 */
import fs from 'node:fs';

const used = [...fs.readFileSync('src/components/ui/icons.tsx', 'utf8').matchAll(/icon\(paths\.(\w+)\)/g)].map((m) => m[1]).sort();
// Badges and tick boxes are small, so theirs are drawn bold.
const WEIGHTS = ['regular', 'fill', 'bold'];

// A path may start with a relative "m". Joined after another path it would start from there instead.
const RELATIVE_START = /^m\s*(-?(?:\d+\.?\d*|\.\d+))[\s,]*(-?(?:\d+\.?\d*|\.\d+))[\s,]*(.*)$/s;
const absolute = (d) => d.replace(RELATIVE_START, (_, x, y, rest) => `M${x} ${y}${/^[-.\d]/.test(rest) ? 'l' : ''}${rest}`);

const outlines = (name) => {
  const source = fs.readFileSync(`node_modules/phosphor-react-native/src/defs/${name}.tsx`, 'utf8');
  return WEIGHTS.map((weight) => {
    const part = source.split(/\n {2}\[\n/).find((p) => p.trimStart().startsWith(`'${weight}'`));
    const d = [...(part ?? '').matchAll(/<Path\s[^>]*?d="([^"]+)"/g)].map((m) => m[1]);
    if (!d.length) throw new Error(`${name} has no ${weight} outline`);
    return `    ${weight}: '${d.map((one, i) => (i ? absolute(one) : one)).join('')}',`;
  });
};

fs.writeFileSync(
  'src/components/ui/iconPaths.ts',
  `// Made by scripts/icon-paths.mjs from phosphor-react-native (MIT). Do not edit.
export const paths = {
${used.map((name) => `  ${name}: {\n${outlines(name).join('\n')}\n  },`).join('\n')}
};
`,
);
console.log(used.length, 'icons');
