// Architecture rules: core/ must not import modes/; a mode must not import another mode.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../src/', import.meta.url));
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const bad = [];
for (const file of walk(root).filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\./.test(f))) {
  const rel = file.slice(root.length).replace(/\\/g, '/');
  const imports = [...readFileSync(file, 'utf8').matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
  if (rel.startsWith('core/') && imports.some((i) => /(^|\/)modes(\/|$)/.test(i))) bad.push(`${rel}: core imports modes`);
  const m = rel.match(/^modes\/([^/]+)\//);
  if (m) {
    for (const i of imports) {
      const other = i.match(/modes\/([^/]+)/) || (i.startsWith('../') && !i.startsWith('../../') ? i.match(/^\.\.\/([^/]+)/) : null);
      if (other && other[1] !== m[1] && other[1] !== 'registry' && other[1] !== '..') bad.push(`${rel}: imports another mode (${i})`);
    }
  }
}
if (bad.length) { console.error('boundary violations:\n - ' + bad.join('\n - ')); process.exit(1); }
console.log('lint-boundaries: OK');
